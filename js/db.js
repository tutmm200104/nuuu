// ============================================================
// db.js — IndexedDB 存储核心（优化版）
// 改动说明：
//   ① 图片存储：base64 → Blob（节省约 60% 空间）
//   ② 持久化存储：启动时申请防浏览器自动清除
//   ③ 存储监控：可随时查看已用/总量
//   ④ 文本压缩：>2KB 的数据自动 gzip 压缩（节省 50%~80%）
// 接口 100% 向后兼容其他 js 文件无需任何修改
// ============================================================

class DB {
    constructor(dbName = 'AIPhoneDB', version = 1) {
        this.dbName = dbName;
        this.version = version;
        this.db = null;

        // 检测浏览器是否支持原生压缩 API
        this._compressionAvailable =
            typeof CompressionStream !== 'undefined' &&
            typeof DecompressionStream !== 'undefined';

        // 超过此字节数的文本数据才会尝试压缩（避免对小数据做无意义压缩）
        this._COMPRESS_THRESHOLD = 2048; // 2KB

        // 初始化 Promise，所有读写操作都会 await 它
        this.ready = this._init();
    }

    // ==========================================
    // 初始化流程
    // ==========================================

    async _init() {
        await this._openDB();
        // 以下两个不影响核心功能后台静默执行
        this._requestPersistentStorage();
        this._logStorageInfo();
    }

    _openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains('images')) {
                    db.createObjectStore('images', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('data')) {
                    db.createObjectStore('data', { keyPath: 'key' });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log('✅ IndexedDB 初始化完成');
                resolve();
            };

            request.onerror = (event) => {
                console.error('❌ IndexedDB 初始化失败', event);
                reject(event);
            };
        });
    }

    /**
     * 申请持久化存储权限
     * 授权后浏览器不会在空间不足时自动清除您的数据
     */
    async _requestPersistentStorage() {
        try {
            if (navigator.storage && navigator.storage.persist) {
                const granted = await navigator.storage.persist();
                console.log(granted
                    ? '✅ 持久化存储已授权数据不会被浏览器自动清除'
                    : '⚠️ 持久化存储未授权浏览器可能在空间不足时清除数据');
            }
        } catch (e) {
            console.warn('持久化存储请求失败:', e);
        }
    }

    /**
     * 在控制台打印当前存储用量（仅供开发调试）
     */
    async _logStorageInfo() {
        try {
            const info = await this.getStorageInfo();
            if (info) {
                console.log(
                    `📊 存储用量: ${info.usedMB} MB / ${info.totalMB} MB (${info.percentUsed}%)` +
                    (info.persistent ? ' [持久化]' : ' [非持久化]')
                );
            }
        } catch (e) {
            // 静默忽略
        }
    }

    // ==========================================
    // 内部工具方法
    // ==========================================

    /** Blob/File → base64 Data URL */
    _blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    /** base64 Data URL → Blob（用于将旧格式转为 Blob 存储） */
    _base64ToBlob(base64Str) {
        try {
            const parts = base64Str.split(',');
            if (parts.length < 2) return null;
            const mimeMatch = parts[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
            const binaryStr = atob(parts[1]);
            const bytes = new Uint8Array(binaryStr.length);
            for (let i = 0; i < binaryStr.length; i++) {
                bytes[i] = binaryStr.charCodeAt(i);
            }
            return new Blob([bytes], { type: mime });
        } catch (e) {
            console.warn('base64 → Blob 转换失败:', e);
            return null;
        }
    }

    /** ArrayBuffer → base64 字符串（用于压缩后存储） */
    _arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        // 分块处理避免 call stack 溢出
        const chunkSize = 8192;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode.apply(null, chunk);
        }
        return btoa(binary);
    }

    /** base64 字符串 → ArrayBuffer（用于解压） */
    _base64ToArrayBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    // ==========================================
    // gzip 压缩 / 解压（浏览器原生 CompressionStream）
    // ==========================================

    /** 将字符串压缩为 ArrayBuffer */
    async _compress(str) {
        const inputBytes = new TextEncoder().encode(str);
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        writer.write(inputBytes);
        writer.close();

        const reader = cs.readable.getReader();
        const chunks = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
        }

        let totalLength = 0;
        for (const chunk of chunks) totalLength += chunk.length;
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result.buffer;
    }

    /** 将 ArrayBuffer 解压为字符串 */
    async _decompress(buffer) {
        const ds = new DecompressionStream('gzip');
        const writer = ds.writable.getWriter();
        writer.write(new Uint8Array(buffer));
        writer.close();

        const reader = ds.readable.getReader();
        const chunks = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
        }

        let totalLength = 0;
        for (const chunk of chunks) totalLength += chunk.length;
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return new TextDecoder().decode(result);
    }

    // ==========================================
    // 图片存储（Blob 格式，比 base64 节省约 60%）
    // ==========================================

    /**
     * 保存图片
     * @param {Blob|File|string} blobOrBase64 - 支持 Blob、File 或 base64 Data URL
     * @returns {string} 图片 ID
     *
     * 【兼容性说明】
     *  - 新数据：统一转为 Blob 存储（省空间）
     *  - 读取时：自动转回 base64 Data URL 返回（和旧版行为完全一致）
     */
    async saveImage(blobOrBase64) {
        await this.ready;
        const id = 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

        let blobData;

        if (blobOrBase64 instanceof Blob || blobOrBase64 instanceof File) {
            // 已经是 Blob/File，直接存储
            blobData = blobOrBase64;
        } else if (typeof blobOrBase64 === 'string' && blobOrBase64.startsWith('data:')) {
            // base64 Data URL → 转为 Blob 存储以节省空间
            const converted = this._base64ToBlob(blobOrBase64);
            blobData = converted || blobOrBase64; // 转换失败则回退为原字符串
        } else {
            // 其他格式（普通 URL 等），原样存储
            blobData = blobOrBase64;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['images'], 'readwrite');
            const store = transaction.objectStore('images');
            const request = store.put({ id, data: blobData });
            request.onsuccess = () => resolve(id);
            request.onerror = (e) => reject(e);
        });
    }

    /**
     * 读取图片
     * @param {string} id - 图片 ID
     * @returns {string|null} base64 Data URL（与旧版返回格式完全相同）
     *
     * 【兼容性说明】
     *  - 旧数据（base64 字符串）：直接返回
     *  - 新数据（Blob）：自动转为 base64 Data URL 返回
     */
    async getImage(id) {
        await this.ready;

        const record = await new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['images'], 'readonly');
            const store = transaction.objectStore('images');
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e);
        });

        if (!record || record.data === null || record.data === undefined) return null;

        // 新格式：Blob → 转为 base64 Data URL 返回
        if (record.data instanceof Blob) {
            return await this._blobToBase64(record.data);
        }

        // 旧格式：已经是 base64 字符串直接返回
        return record.data;
    }

    /**
     * 删除图片
     * @param {string} id - 图片 ID
     */
    async deleteImage(id) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['images'], 'readwrite');
            const store = transaction.objectStore('images');
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    }

    // ==========================================
    // 数据存储（自动压缩大文本节省 50%~80%）
    // ==========================================

    /**
     * 保存数据
     * @param {string} key - 键名
     * @param {*} value - 任意可序列化的值
     *
     * 【存储格式说明】
     *  - 小数据 (<2KB) 或压缩不划算：{ key, value }（与旧版完全相同）
     *  - 大数据 (≥2KB) 且压缩有效：{ key, _c: "gzip压缩后的base64" }
     *  - getData 读取时自动识别格式调用方完全无感知
     */
    async saveData(key, value) {
        await this.ready;

        let storeObj = { key, value };

        // 尝试压缩大数据
        if (this._compressionAvailable && value !== undefined && value !== null) {
            try {
                const jsonStr = JSON.stringify(value);
                if (jsonStr && jsonStr.length > this._COMPRESS_THRESHOLD) {
                    const compressedBuffer = await this._compress(jsonStr);
                    const compressedBase64 = this._arrayBufferToBase64(compressedBuffer);

                    // 只在确实节省空间时才使用压缩（至少省 10%）
                    if (compressedBase64.length < jsonStr.length * 0.9) {
                        storeObj = { key, _c: compressedBase64 };
                    }
                }
            } catch (e) {
                // 压缩失败（如循环引用等），静默回退为原始存储
                console.warn('数据压缩失败使用原始格式存储:', e);
            }
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['data'], 'readwrite');
            const store = transaction.objectStore('data');
            const request = store.put(storeObj);
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    }

    /**
     * 读取数据
     * @param {string} key - 键名
     * @returns {*} 原始值（自动解压调用方无感知）
     */
    async getData(key) {
        await this.ready;

        const record = await new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['data'], 'readonly');
            const store = transaction.objectStore('data');
            const request = store.get(key);
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e);
        });

        if (!record) return null;

        // 检测是否为压缩格式
        if (record._c !== undefined) {
            try {
                const buffer = this._base64ToArrayBuffer(record._c);
                const jsonStr = await this._decompress(buffer);
                return JSON.parse(jsonStr);
            } catch (e) {
                console.error('数据解压失败:', e);
                return null;
            }
        }

        // 未压缩格式（旧数据或小数据）
        return record.value;
    }

    /**
     * 删除数据
     * @param {string} key - 键名
     */
    async deleteData(key) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['data'], 'readwrite');
            const store = transaction.objectStore('data');
            const request = store.delete(key);
            request.onsuccess = () => resolve();
            request.onerror = (e) => reject(e);
        });
    }

    // ==========================================
    // 存储空间监控与管理
    // ==========================================

    /**
     * 获取当前存储空间信息
     * @returns {Object|null} { used, total, usedMB, totalMB, percentUsed, persistent }
     *
     * 使用示例：
     *   const info = await db.getStorageInfo();
     *   console.log(`已用 ${info.usedMB} MB，共 ${info.totalMB} MB`);
     */
    async getStorageInfo() {
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const estimate = await navigator.storage.estimate();
                const persisted = navigator.storage.persisted
                    ? await navigator.storage.persisted()
                    : false;
                return {
                    used: estimate.usage,
                    total: estimate.quota,
                    usedMB: (estimate.usage / (1024 * 1024)).toFixed(2),
                    totalMB: (estimate.quota / (1024 * 1024)).toFixed(2),
                    usedGB: (estimate.usage / (1024 * 1024 * 1024)).toFixed(3),
                    totalGB: (estimate.quota / (1024 * 1024 * 1024)).toFixed(3),
                    percentUsed: ((estimate.usage / estimate.quota) * 100).toFixed(2),
                    persistent: persisted
                };
            }
        } catch (e) {
            console.warn('获取存储信息失败:', e);
        }
        return null;
    }

    /** 获取数据表中所有键名 */
    async getAllDataKeys() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['data'], 'readonly');
            const store = transaction.objectStore('data');
            const request = store.getAllKeys();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = (e) => reject(e);
        });
    }

    /** 获取图片表中所有键名 */
    async getAllImageKeys() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['images'], 'readonly');
            const store = transaction.objectStore('images');
            const request = store.getAllKeys();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = (e) => reject(e);
        });
    }

    /** 获取数据条目总数 */
    async getDataCount() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['data'], 'readonly');
            const store = transaction.objectStore('data');
            const request = store.count();
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e);
        });
    }

    /** 获取图片总数 */
    async getImageCount() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['images'], 'readonly');
            const store = transaction.objectStore('images');
            const request = store.count();
            request.onsuccess = () => resolve(request.result);
            request.onerror = (e) => reject(e);
        });
    }

    /** 清空所有数据和图片 */
    async clearAll() {
        await this.ready;
        const tx = this.db.transaction(['data', 'images'], 'readwrite');
        tx.objectStore('data').clear();
        tx.objectStore('images').clear();
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => {
                console.log('🗑️ 所有数据已清空');
                resolve();
            };
            tx.onerror = (e) => reject(e);
        });
    }
}

window.db = new DB();
