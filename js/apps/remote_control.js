// 甜心遥控 - 真实蓝牙控制模块 V3.0
// 已适配: Lovense / Svakom(v1~v3) / Kisstoy / Satisfyer / MagicMotion
//         Leten / Cachito / Galaku / Wowyes / MonsterPub / 谜姬 / QH芯片通用
// 支持 Web Bluetooth API + 自动协议探测 + 手动协议切换

window.RemoteApp = {
    device: null,
    server: null,
    service: null,
    characteristic: null,
    notifyChar: null,
    isVirtual: false,
    currentIntensity: 0,
    currentSuction: 0,
    detectedBrand: null,
    activeProtocol: null,
    probeResponses: [],
    pulseTimer: null,
    aiControlActive: false,
        gearCount: 0,        // 0=使用协议默认档位  设为5则自动分5档
    _writeQueue: [],      // 蓝牙写入队列
    _isWriting: false,    // 写入锁


    // ===== Intiface 模式属性 =====
    intifaceClient: null,
    intifaceDevice: null,
    connectionMode: 'ble',    // 'ble' | 'intiface'
    buttplugLoaded: false,


    // ================================================================
    //  协议库 — 每个协议包含 label / init / vibrate / suction
    //  init 返回握手指令(Uint8Array)，无需握手则返回 null
    //  vibrate(pct) / suction(pct) 接收 0-100 返回 Uint8Array
    // ================================================================
    PROTOCOL_LIB: {

        // ---------- Lovense ----------
        lovense: {
            label: 'Lovense',
            gearCount: 20,
            init: function() { return new TextEncoder().encode('DeviceType;'); },
            vibrate: function(pct) {
                var lv = Math.round(pct * 20 / 100);
                return new TextEncoder().encode('Vibrate:' + lv + ';');
            },
            suction: function(pct) {
                var lv = Math.round(pct * 3 / 100);
                return new TextEncoder().encode('Air:Level:' + lv + ';');
            },
            rotate: function(pct) {
                var lv = Math.round(pct * 20 / 100);
                return new TextEncoder().encode('Rotate:' + lv + ';');
            }
        },

        // ---------- Svakom 经典 v1 (Ella / Emma / Primo 等老款) ----------
        svakom_v1: {
            label: 'Svakom 经典 v1',
            gearCount: 19,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 19 / 100);
                return new Uint8Array([0x55, 0x04, 0x03, 0x00, lv, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 19 / 100);
                return new Uint8Array([0x55, 0x04, 0x03, 0x01, lv, 0x00]);
            }
        },

        // ---------- Svakom 新款 v2 (Alberta相姬 / Phoenix Neo 等) ----------
        svakom_v2: {
            label: 'Svakom 新款 v2',
            gearCount: 10,
            init: function() {
                return new Uint8Array([0x55, 0x02, 0x00, 0x00]);
            },
            vibrate: function(pct) {
                var lv = Math.round(pct * 10 / 100);
                var d = [0x55, 0x03, 0x01, lv];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 10 / 100);
                var d = [0x55, 0x03, 0x02, lv];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            }
        },

        // ---------- Svakom 扩展 v3 (Connection App系列 / 双马达) ----------
        svakom_v3: {
            label: 'Svakom 扩展 v3',
            gearCount: 0,
            init: function() {
                return new Uint8Array([0x55, 0x02, 0x00, 0x00]);
            },
            vibrate: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                var d = [0x55, 0x06, 0x01, 0x01, lv, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                var d = [0x55, 0x06, 0x01, 0x02, lv, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            }
        },
        // ---------- QH-SX 吮吸芯片 (QH-SX007E 等，v3包格式 + 0x03 SET命令) ----------
        // ---------- QH-SX 吮吸芯片 (QH-SX007E 等，v3包格式 + 0x03 SET命令) ----------
        qh_sx: {
            label: 'QH-SX 吮吸芯片',
            gearCount: 10,
            init: function() {
                // 发送 ENABLE 命令（0x02）使能通道1电机 作为握手
                var d = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            enableVib: function() {
                // 使能震动电机 (通道1)
                var d = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            enableSuc: function() {
                // 使能吮吸电机 (通道2)
                var d = [0x55, 0x06, 0x02, 0x02, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            vibrate: function(pct) {
                // 使用 0x03 SET 命令档位 0~10
                var lv = Math.round(pct * 10 / 100);
                var d = [0x55, 0x06, 0x03, 0x01, lv, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            suction: function(pct) {
                var lv = Math.round(pct);
                var d = [0x55, 0x06, 0x03, 0x02, lv, 0x01];

                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            }
        },

        // ---------- MLC/QH-SX 电机使能协议 (MLC-186-B 等贴牌吮吸设备) ----------
        mlc_qh_sx: {
            label: 'MLC/QH-SX (电机使能)',
            gearCount: 10,
            init: function() {
                // 使能通道1电机 作为握手
                var d = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            enableVib: function() {
                var d = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            enableSuc: function() {
                var d = [0x55, 0x06, 0x02, 0x02, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            vibrate: function(pct) {
                // 0x03 SET 命令 通道1 档位0~10 mode=0x01连续模式
                var lv = Math.round(pct * 10 / 100);
                var d = [0x55, 0x06, 0x03, 0x01, lv, 0x01];


                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            suction: function(pct) {
                // 0x03 SET 命令 通道2 档位0~10 mode=0x01连续模式
                var lv = Math.round(pct * 10 / 100);
                var d = [0x55, 0x06, 0x03, 0x02, lv, 0x01];

                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            }
        },

        // ---------- MLC-186 终极兼容包 (针对部分无反应情况) ----------
        mlc_ultimate: {
            label: 'MLC-186 (终极防爆全射模式)',
            gearCount: 10,
            init: null, // 不发送易触发死机的 Enable 指令
            vibrate: function(pct) {
                var lv100 = Math.round(pct * 100 / 100);
                var lv10 = Math.round(pct * 10 / 100);
                if (pct > 0 && lv10 === 0) lv10 = 1;
                
                var cmds = [];
                // 组合1: 长包 Cmd=0x01 Speed 0-100 (原始MLC)
                var d1 = [0x55, 0x06, 0x01, 0x01, lv100, 0x00];
                var xor1 = 0; for (var i = 0; i < d1.length; i++) xor1 ^= d1[i];
                d1.push(xor1);
                cmds.push(new Uint8Array(d1));

                // 组合2: 短包 Cmd=0x03 Set 0-10 (Svakom v2 变种)
                var d2 = [0x55, 0x03, 0x01, lv10];
                var xor2 = 0; for (var i = 0; i < d2.length; i++) xor2 ^= d2[i];
                d2.push(xor2);
                cmds.push(new Uint8Array(d2));

                // 组合3: 长包 Cmd=0x03 Set 0-10 Mode=1 (QH-SX)
                var d3 = [0x55, 0x06, 0x03, 0x01, lv10, 0x01];
                var xor3 = 0; for (var i = 0; i < d3.length; i++) xor3 ^= d3[i];
                d3.push(xor3);
                cmds.push(new Uint8Array(d3));

                return cmds;
            },
            suction: function(pct) {
                var lv100 = Math.round(pct * 100 / 100);
                var lv10 = Math.round(pct * 10 / 100);
                
                var cmds = [];
                // 组合1: 长包 Cmd=0x01 Speed 0-100
                var d1 = [0x55, 0x06, 0x01, 0x02, lv100, 0x00];
                var xor1 = 0; for (var i = 0; i < d1.length; i++) xor1 ^= d1[i];
                d1.push(xor1);
                cmds.push(new Uint8Array(d1));

                // 组合2: 短包 Cmd=0x03 Set 0-10
                var d2 = [0x55, 0x03, 0x02, lv10];
                var xor2 = 0; for (var i = 0; i < d2.length; i++) xor2 ^= d2[i];
                d2.push(xor2);
                cmds.push(new Uint8Array(d2));

                // 组合3: 长包 Cmd=0x03 Set 0-10 Mode=1
                var d3 = [0x55, 0x06, 0x03, 0x02, lv10, 0x01];
                var xor3 = 0; for (var i = 0; i < d3.length; i++) xor3 ^= d3[i];
                d3.push(xor3);
                cmds.push(new Uint8Array(d3));

                return cmds;
            }
        },

        // ---------- MLC-186 (Alberta相姬 / 国产QH-SX吮吸板 OEM) ----------
        // 保留原版作为备选
        mlc_186: {
            label: 'MLC-186 (原版)',
            gearCount: 10,
            init: function() {
                // 同时使能通道1+通道2电机 作为握手
                var d1 = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor1 = 0; for (var i = 0; i < d1.length; i++) xor1 ^= d1[i];
                d1.push(xor1);
                return new Uint8Array(d1);
            },
            enableVib: function() {
                var d = [0x55, 0x06, 0x02, 0x01, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            enableSuc: function() {
                var d = [0x55, 0x06, 0x02, 0x02, 0x01, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            vibrate: function(pct) {
                // 命令 0x01 (速度设定) 通道1 档位0~100 mode=0x00
                var lv = Math.round(pct * 100 / 100);
                var d = [0x55, 0x06, 0x01, 0x01, lv, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            },
            suction: function(pct) {
                // 命令 0x01 (速度设定) 通道2 档位0~100 mode=0x00
                var lv = Math.round(pct * 100 / 100);
                var d = [0x55, 0x06, 0x01, 0x02, lv, 0x00];
                var xor = 0; for (var i = 0; i < d.length; i++) xor ^= d[i];
                d.push(xor);
                return new Uint8Array(d);
            }
        },

        // ---------- QH 全和芯片通用 (大量国产贴牌设备) ----------
        qh_generic_a: {
            label: 'QH芯片 格式A',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x05, 0x03, 0x01, lv, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x05, 0x03, 0x02, lv, 0x00]);
            }
        },

        qh_generic_b: {
            label: 'QH芯片 格式B',
            gearCount: 0,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x01, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x02, lv]);
            }
        },

        qh_generic_c: {
            label: 'QH芯片 格式C',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xAA, 0x01, lv, 0x55]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xAA, 0x02, lv, 0x55]);
            }
        },

        qh_generic_d: {
            label: 'QH芯片 格式D (单字节速度)',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x03, 0x01, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x03, 0x02, lv]);
            }
        },

        qh_generic_e: {
            label: 'QH芯片 格式E',
            gearCount: 0,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x55, 0x01, lv, 0xAA]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x55, 0x02, lv, 0xAA]);
            }
        },

        // ---------- Kisstoy ----------
        kisstoy: {
            label: 'Kisstoy',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x03, 0x00, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x03, 0x01, lv]);
            }
        },

        // ---------- Satisfyer ----------
        satisfyer: {
            label: 'Satisfyer',
            gearCount: 0,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct);
                return new Uint8Array([0x01, 0x01, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct);
                return new Uint8Array([0x02, 0x01, lv]);
            }
        },

        // ---------- MagicMotion 秘蜜思 ----------
        magic_motion: {
            label: 'MagicMotion',
            gearCount: 0,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct);
                return new Uint8Array([0x0b, 0xff, 0x04, 0x0a, lv, 0x64, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct);
                return new Uint8Array([0x0b, 0xff, 0x04, 0x08, lv, 0x64, 0x00]);
            }
        },

        // ---------- Leten 雷霆暴风 ----------
        leten: {
            label: 'Leten 雷霆暴风',
            gearCount: 9,
            init: function() {
                return new Uint8Array([0x55, 0x01, 0x00, 0xAA]);
            },
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x55, 0x03, 0x01, lv, 0xAA]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x55, 0x03, 0x02, lv, 0xAA]);
            }
        },

        // ---------- Cachito 凯趣 ----------
        cachito: {
            label: 'Cachito 凯趣',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xA5, 0x01, lv, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xA5, 0x02, lv, 0x00]);
            }
        },

        // ---------- Galaku ----------
        galaku: {
            label: 'Galaku',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xAA, 0x55, 0x01, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0xAA, 0x55, 0x02, lv]);
            }
        },

        // ---------- Wowyes 欧亚思 ----------
        wowyes: {
            label: 'Wowyes 欧亚思',
            gearCount: 0,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x06, 0x01, lv, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 100 / 100);
                return new Uint8Array([0x06, 0x02, lv, 0x00]);
            }
        },

        // ---------- Monster Pub ----------
        monster_pub: {
            label: 'Monster Pub',
            gearCount: 20,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 20 / 100);
                return new Uint8Array([0x55, 0xAA, 0x03, 0x01, lv]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 20 / 100);
                return new Uint8Array([0x55, 0xAA, 0x03, 0x02, lv]);
            }
        },

        // ---------- 谜姬 Mizzzee ----------
        mizzzee: {
            label: '谜姬 Mizzzee',
            gearCount: 9,
            init: null,
            vibrate: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x04, 0x01, lv, 0x00]);
            },
            suction: function(pct) {
                var lv = Math.round(pct * 9 / 100);
                return new Uint8Array([0x04, 0x02, lv, 0x00]);
            }
        }
    },

    // ================================================================
    //  品牌识别库 — 设备名关键词 → 优先尝试的协议列表
    // ================================================================
    BRAND_DB: {

        lovense: {
            label: 'Lovense',
            namePatterns: ['nora','max','lush','hush','ambi','osci','edge','domi','hyphy',
                           'mission','calor','ferri','exomoon','tenera','gush','gemini',
                           'ridge','vulse','solace','gravity','flexer','lvs-','lovense'],
            serviceUUIDs: ['0000fff0-0000-1000-8000-00805f9b34fb'],
            writeCharUUIDs: ['0000fff2-0000-1000-8000-00805f9b34fb'],
    notifyCharUUIDs: ['0000fff1-0000-1000-8000-00805f9b34fb'],
            protocols: ['lovense']
        },

        svakom_classic: {
            label: 'Svakom 经典',
            namePatterns: ['ella','emma','primo','robin','siime','echo','lily',
                           'cici','svk-','svakom'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000ffe5-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['svakom_v1', 'svakom_v2', 'svakom_v3']
        },

        svakom_new: {
            label: 'Svakom 新款',
            namePatterns: ['alberta','相姬','phoenix','alex','connection','iker','vick',
                           'edeny','mora','cookie','tyler','nova','erica','hanako',
                           'aika','keri','tammy','iris','luna','candy','吸',
                           'qh-sx','qh-vb','qh-rt','qh-ms','sx007','sx008','sx009',
                           'sx010','sx011','sx012','vb00','qh-',
],


                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000ffe5-0000-1000-8000-00805f9b34fb',
                '0000fff0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['mlc_qh_sx', 'qh_sx', 'svakom_v2', 'svakom_v3', 'svakom_v1',

                         'qh_generic_a', 'qh_generic_b', 'qh_generic_c',
                         'qh_generic_d', 'qh_generic_e']

        },
        mlc_186: {
            label: 'MLC-186 (Alberta相姬)',
            namePatterns: ['mlc-186-b','mlc-186','mlc_186','mlc186','mlc'],
            serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],
            protocols: ['mlc_ultimate', 'mlc_186', 'mlc_qh_sx', 'svakom_v2', 'qh_sx', 'svakom_v3',
                         'svakom_v1', 'qh_generic_a', 'qh_generic_b']
        },

        kisstoy: {
            label: 'Kisstoy',
            namePatterns: ['kisstoy','kst','kiss toy','t-rex','polly','miss vv','miss v',
                           'a-king','s-king','mr.q','kist','tina mini','kt-'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000fff0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['kisstoy', 'qh_generic_b', 'qh_generic_d']
        },

        satisfyer: {
            label: 'Satisfyer',
            namePatterns: ['satisfyer','sf ','sat-'],
            serviceUUIDs: ['45440001-0451-4000-b000-000000000000'],
            protocols: ['satisfyer']
        },

        magic_motion: {
            label: 'MagicMotion',
            namePatterns: ['magic motion','magic_motion','vini','fugu','umi','nyx',
                           'krush','equinox','awaken','zenith','bobi','dante','flamingo',
                           'candy','nero','bunny','mm-'],
            serviceUUIDs: ['0000ffe5-0000-1000-8000-00805f9b34fb',
                           '78667579-7b48-43db-b8c5-7928a6b0a335'],
            protocols: ['magic_motion']
        },

        leten: {
            label: 'Leten 雷霆暴风',
            namePatterns: ['leten','lt-','thunderstorm','雷霆','暴风','来乐',
                           'lt_','eidolon','secretplay'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000fff0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['leten', 'qh_generic_a', 'qh_generic_e']
        },

        cachito: {
            label: 'Cachito 凯趣',
            namePatterns: ['cachito','cct-','cct_','凯趣','kaiqu'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['cachito', 'qh_generic_a', 'qh_generic_b']
        },

        galaku: {
            label: 'Galaku',
            namePatterns: ['galaku','glk-','glk_','gal-'],
                       serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['galaku', 'qh_generic_a', 'qh_generic_b']
        },

        wowyes: {
            label: 'Wowyes 欧亚思',
            namePatterns: ['wowyes','wy-','wy_','欧亚思','oyas'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['wowyes', 'qh_generic_a', 'qh_generic_b']
        },

        monster_pub: {
            label: 'Monster Pub',
            namePatterns: ['monster','mst-','mst_','monster pub'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['monster_pub', 'qh_generic_a']
        },

        mizzzee: {
            label: '谜姬 Mizzzee',
            namePatterns: ['mizzzee','mzz','mjoy','谜姬','mi-ji'],
                        serviceUUIDs: [
                '0000ffe0-0000-1000-8000-00805f9b34fb'
            ],

            protocols: ['mizzzee', 'qh_generic_a', 'qh_generic_b']
        }
    },
    // ================================================================
    //  加载 Buttplug.js 库（Intiface 模式需要）
    // ================================================================
    loadButtplugJS: function() {
        var self = this;
        return new Promise(function(resolve, reject) {
            if (window.buttplug) {
                self.buttplugLoaded = true;
                resolve();
                return;
            }
            var script = document.createElement('script');
            // 方式1：如果你把 buttplug.js 放在同目录下
            // script.src = './buttplug.js';
            // 方式2：从 CDN 加载
            script.src = 'https://cdn.jsdelivr.net/npm/buttplug@3.2.2/dist/web/buttplug.min.js';
            script.onload = function() {
                console.log('[Remote] buttplug.js 加载成功');
                self.buttplugLoaded = true;
                resolve();
            };
            script.onerror = function() {
                reject(new Error('buttplug.js 加载失败请检查网络或改用本地文件'));
            };
            document.head.appendChild(script);
        });
    },

    // ================================================================
    //  通过 Intiface 连接设备
    // ================================================================
    connectViaIntiface: async function() {
        var self = this;
        try {
            this.updateStatus('connecting', '正在加载 Buttplug.js...');
            await this.loadButtplugJS();

            var bp = window.buttplug;
            var urlInput = document.getElementById('intifaceUrlInput');
            var serverUrl = (urlInput && urlInput.value) ? urlInput.value : 'ws://127.0.0.1:12345';

            this.updateStatus('connecting', '正在连接 Intiface Central...');

            // 每次连接前创建新的 Client
            this.intifaceClient = new bp.ButtplugClient('SweetRemote');

            this.intifaceClient.addListener('deviceadded', function(dev) {
                console.log('[Intiface] 发现设备:', dev.name);
                self.intifaceDevice = dev;
                self.connectionMode = 'intiface';
                self.isVirtual = false;

                // 更新 UI
                self.updateStatus('connected', dev.name);

                var brandTag = document.getElementById('remoteBrandTag');
                if (brandTag) {
                    brandTag.style.display = 'inline-block';

                    var caps = [];
                    if (dev.vibrateAttributes && dev.vibrateAttributes.length > 0) {
                        caps.push('震动×' + dev.vibrateAttributes.length);
                    }
                    if (dev.oscillateAttributes && dev.oscillateAttributes.length > 0) {
                        caps.push('脉动×' + dev.oscillateAttributes.length);
                    }
                    if (dev.rotateAttributes && dev.rotateAttributes.length > 0) {
                        caps.push('旋转×' + dev.rotateAttributes.length);
                    }
                    if (dev.linearAttributes && dev.linearAttributes.length > 0) {
                        caps.push('伸缩×' + dev.linearAttributes.length);
                    }

                    brandTag.innerText = '✅ Intiface 模式 | ' + (caps.length > 0 ? caps.join(' / ') : '设备已就绪');
                    brandTag.style.color = '#e57bab';
                }

                document.getElementById('remoteControlPanel').style.display = 'flex';

                // 隐藏协议选择器（Intiface 模式下不需要）
                var protoBox = document.getElementById('protocolSelectorBox');
                if (protoBox) protoBox.style.display = 'none';

                self.showToast('✅ Intiface 连接成功: ' + dev.name);

                // 连接反馈短震
                self.setVibration(15);
                setTimeout(function() { self.setVibration(0); }, 600);
            });

            this.intifaceClient.addListener('deviceremoved', function(dev) {
                console.log('[Intiface] 设备移除:', dev.name);
                if (self.intifaceDevice && self.intifaceDevice.index === dev.index) {
                    self.intifaceDevice = null;
                    self.onDisconnected();
                }
            });

            this.intifaceClient.addListener('disconnect', function() {
                console.log('[Intiface] 连接断开');
                self.onDisconnected();
            });

            var connector = new bp.ButtplugBrowserWebsocketClientConnector(serverUrl);
            await this.intifaceClient.connect(connector);

            this.updateStatus('connecting', '已连接服务器正在扫描设备...');
            await this.intifaceClient.startScanning();

            // 检查是否已经有设备连接
            if (this.intifaceClient.devices && this.intifaceClient.devices.length > 0) {
                var dev = this.intifaceClient.devices[0];
                self.intifaceDevice = dev;
                self.connectionMode = 'intiface';
                self.isVirtual = false;
                self.updateStatus('connected', dev.name);
                document.getElementById('remoteControlPanel').style.display = 'flex';
                self.showToast('✅ Intiface 连接成功: ' + dev.name);
            }

        } catch(e) {
            var errorMsg = (e && e.message) ? e.message : (e ? String(e) : '未知错误（连接被拒绝或服务器未启动）');
            console.error('[Intiface] 连接出错:', e);
            this.updateStatus('disconnected', '连接失败');
            this.intifaceClient = null;

            var msg = 'Intiface 连接失败: ' + errorMsg + '\n\n请确认:\n';
            msg += '1. 已安装并启动 Intiface Central (https://intiface.com/central/)\n';
            msg += '2. Intiface 中已点击「开始服务器」\n';
            msg += '3. 服务器地址正确（默认 ws://127.0.0.1:12345）\n';
            msg += '4. 玩具已开机并在 Intiface 的设备列表中出现';
            alert(msg);
        }

    },

    // ================================================================
    //  断开 Intiface 连接
    // ================================================================
    disconnectIntiface: async function() {
        if (this.intifaceClient) {
            try {
                await this.intifaceClient.disconnect();
            } catch(e) {
                console.warn('[Intiface] disconnect error:', e);
            }
            this.intifaceClient = null;
        }
        this.intifaceDevice = null;
        this.connectionMode = 'ble';
    },

    // ================================================================
    //  初始化
    // ================================================================
    init: function() {
        console.log('[Remote] 初始化 V3.0...');
        this.renderUI();
        this.bindEvents();
    },

    renderUI: function() {
        var container = document.getElementById('remoteApp');
        if (!container) return;

        container.className = 'app-container remote-app';
        container.style.display = 'none';

        // 构建协议选择器的 option 列表
        var protocolOptions = '<option value="">自动探测</option>';
        for (var pKey in this.PROTOCOL_LIB) {
            if (!this.PROTOCOL_LIB.hasOwnProperty(pKey)) continue;
            protocolOptions += '<option value="' + pKey + '">' + this.PROTOCOL_LIB[pKey].label + ' (' + pKey + ')</option>';
        }

        container.innerHTML = '\
            <div class="remote-header">\
                <button class="remote-back-btn" id="closeRemoteBtn"><i class="fas fa-chevron-left"></i></button>\
                <div class="remote-header-title">\
                    <i class="fas fa-gamepad"></i> 甜心遥控\
                </div>\
                <div style="width: 20px;"></div>\
            </div>\
\
            <div class="remote-content">\
\
                <div class="device-status-card">\
                    <div class="status-icon" id="remoteStatusIcon">\
                        <i class="fab fa-bluetooth-b"></i>\
                    </div>\
                    <div class="status-text" id="remoteStatusText">未连接设备</div>\
                    <div class="device-name" id="remoteDeviceName">点击下方按钮搜索附近的玩具</div>\
                    <div class="brand-tag" id="remoteBrandTag" style="display:none; margin-top:6px; font-size:12px; color:#e57bab; background:rgba(229,123,171,0.12); padding:3px 10px; border-radius:20px;"></div>\
\
                    <button class="btn-connect" id="btnScanDevice">\
                        <i class="fas fa-search"></i> 扫描蓝牙设备\
                    </button>\
\
                    <div style="margin-top:10px; font-size:12px; color:#999; cursor:pointer; text-decoration:underline;" id="btnVirtualMode">\
                        设备不支持蓝牙？试用演示模式\
                    </div>\
\
                    <div style="margin-top:16px; padding-top:14px; border-top:1px solid rgba(229,123,171,0.2);">\
                        <div style="font-size:13px; color:#e57bab; margin-bottom:8px; font-weight:bold;">📡 方式二：通过 Intiface Central 连接（推荐）</div>\
                        <div style="display:flex; gap:8px; align-items:center;">\
                            <input type="text" id="intifaceUrlInput" value="ws://127.0.0.1:12345" \
                                style="flex:1; padding:8px 12px; border-radius:10px; border:1px solid rgba(229,123,171,0.3); background:rgba(255,255,255,0.05); color:inherit; font-size:13px; outline:none;" \
                                placeholder="Intiface 服务器地址">\
                            <button class="btn-connect" id="btnIntifaceConnect" style="white-space:nowrap; padding:8px 16px;">\
                                <i class="fas fa-plug"></i> 连接\
                            </button>\
                        </div>\
                        <div style="font-size:11px; color:#999; margin-top:8px; line-height:1.7;">\
                            ✅ 支持 200+ 种玩具品牌兼容性远强于直连蓝牙<br>\
                            1. 下载安装 <a href="https://intiface.com/central/" target="_blank" style="color:#e57bab; text-decoration:underline;">Intiface Central</a>（免费支持 Win/Mac/Linux/安卓）<br>\
                            2. 打开 Intiface Central → 点「开始服务器」<br>\
                            3. 确保玩具已开机 → 点上方「连接」按钮<br>\
                            <span style="color:#e5a43b;">⚠️ 手机用户：安装安卓版 Intiface Central，然后用手机浏览器打开本页面</span>\
                        </div>\
                    </div>\
\
                </div>\
\
                <div class="control-panel" id="remoteControlPanel">\
\
                    <div class="control-item" id="protocolSelectorBox">\
                        <div class="control-label">\
                            <span>🔧 协议选择</span>\
                            <span id="protocolStatusHint" style="font-size:11px; color:#aaa;">自动</span>\
                        </div>\
                        <select id="protocolSelector" style="width:100%; padding:8px 12px; border-radius:10px; border:1px solid rgba(229,123,171,0.3); background:rgba(255,255,255,0.05); color:inherit; font-size:13px; outline:none;">\
                            ' + protocolOptions + '\
                        </select>\
                        <div style="font-size:11px; color:#aaa; margin-top:6px; line-height:1.5;">\
                            如果自动探测后滑动无反应请手动逐个切换协议并拖动滑条测试\
                        </div>\
                    </div>\
\                    <div class="control-item">\
                        <div class="control-label">\
                            <span>🎚️ 档位数量</span>\
                            <span id="gearCountDisplay">自动</span>\
                        </div>\
                        <div style="display:flex; align-items:center; gap:10px;">\
                            <input type="range" class="pink-slider" id="gearCountSlider" min="0" max="20" value="0" style="flex:1;">\
                            <button id="btnTestBuzz" style="padding:8px 14px; border:none; border-radius:10px; background:linear-gradient(135deg,#e57bab,#c94b8c); color:#fff; font-size:12px; cursor:pointer; white-space:nowrap;">🔔 测试</button>\
                        </div>\
                        <div style="font-size:11px; color:#aaa; margin-top:6px; line-height:1.5;">\
                            拖到0=使用协议默认 | 例：拖到5=每20%一个档位<br>\
                            点击「测试」会短震0.5秒，确认设备是否有反应\
                        </div>\
                    </div>\
\
                    <div class="control-item">\
                        <div class="control-label">\
                            <span>🌬️ 吮吸/旋转</span>\
                            <span id="suctionVal">0%</span>\
                        </div>\
                        <input type="range" class="pink-slider" id="suctionSlider" min="0" max="100" value="0">\
                    </div>\
\
                    <div class="control-item">\
                        <div class="control-label">\
                            <span>💗 震动强度</span>\
                            <span id="vibVal">0%</span>\
                        </div>\
                        <input type="range" class="pink-slider" id="vibSlider" min="0" max="100" value="0">\
                    </div>\
\
                    <div class="control-item">\
                        <div class="control-label">\
                            <span>🌀 脉冲模式</span>\
                        </div>\
                        <div class="pattern-grid">\
                            <div class="pattern-btn" data-pattern="pulse">\
                                <i class="fas fa-heartbeat"></i> 脉冲\
                            </div>\
                            <div class="pattern-btn" data-pattern="wave">\
                                <i class="fas fa-water"></i> 潮汐\
                            </div>\
                            <div class="pattern-btn" data-pattern="fireworks">\
                                <i class="fas fa-fire"></i> 烟花\
                            </div>\
                        </div>\
                    </div>\
\
                    <button class="share-card" id="btnShareControl">\
                        <h3><i class="fas fa-share-alt"></i> 把遥控器交给TA</h3>\
                        <p>发送给QQ好友，让TA来控制强度~</p>\
                    </button>\
                </div>\
\
                <div style="font-size:12px; color:#ccc; margin-top:auto; padding:20px; text-align:center;">\
                    支持 Lovense / Svakom / Kisstoy / Satisfyer / MagicMotion<br>\
                    Leten / Cachito / Galaku / Wowyes / MonsterPub / 谜姬 / QH芯片<br>\
                    请确保在 Chrome/Edge 浏览器中运行\
                </div>\
            </div>\
        ';
                // ===== 免责声明弹窗 =====
        var disclaimerOverlay = document.createElement('div');
        disclaimerOverlay.id = 'remoteDisclaimerOverlay';
        disclaimerOverlay.style.cssText = '\
            display:none; \
            position:fixed; \
            top:0; left:0; right:0; bottom:0; \
            background:rgba(0,0,0,0.75); \
            z-index:99999; \
            display:none; \
            justify-content:center; \
            align-items:center; \
            padding:20px; \
            box-sizing:border-box; \
        ';
        disclaimerOverlay.innerHTML = '\
            <div style="\
                background:linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #1a1a2e 100%); \
                border-radius:20px; \
                padding:32px 28px; \
                max-width:420px; \
                width:100%; \
                max-height: calc(100vh - 40px); \
                overflow-y:auto; \
                -webkit-overflow-scrolling:touch; \
                box-shadow:0 20px 60px rgba(0,0,0,0.5), 0 0 40px rgba(229,123,171,0.15); \
                border:1px solid rgba(229,123,171,0.25); \
                text-align:center; \
                position:relative; \
                box-sizing:border-box; \
            ">\
                <div style="\
                    position:absolute; top:0; left:0; right:0; height:3px; \
                    background:linear-gradient(90deg, #e57bab, #c94b8c, #e57bab); \
                "></div>\
\
                <div style="font-size:40px; margin-bottom:16px;">⚠️</div>\
\
                <h2 style="\
                    color:#e57bab; \
                    font-size:20px; \
                    margin:0 0 8px 0; \
                    font-weight:bold; \
                    letter-spacing:1px; \
                ">炽炽小手机遥控功能</h2>\
\
                <h3 style="\
                    color:#f0c0d8; \
                    font-size:15px; \
                    margin:0 0 22px 0; \
                    font-weight:normal; \
                ">免责声明</h3>\
\
                <div style="\
                    background:rgba(229,123,171,0.08); \
                    border:1px solid rgba(229,123,171,0.2); \
                    border-radius:14px; \
                    padding:20px 18px; \
                    margin-bottom:24px; \
                    text-align:left; \
                ">\
                    <p style="\
                        color:#e8e8e8; \
                        font-size:14px; \
                        line-height:2; \
                        margin:0 0 14px 0; \
                    ">\
                        <span style="color:#e57bab; font-weight:bold; font-size:15px;">一、</span>\
                        使用本功能前请确认您已<span style="color:#e57bab; font-weight:bold;">年满十八周岁（18岁）</span>。\
                        未满十八周岁的用户严禁使用本功能。\
                    </p>\
                    <p style="\
                        color:#e8e8e8; \
                        font-size:14px; \
                        line-height:2; \
                        margin:0 0 14px 0; \
                    ">\
                        <span style="color:#e57bab; font-weight:bold; font-size:15px;">二、</span>\
                        本功能仅限合法的个人学习、技术研究与交流用途，\
                        <span style="color:#f5a0c0; font-weight:bold;">严禁将本功能用于任何违反法律法规、侵犯他人权益或其他非法目的</span>。\
                    </p>\
                    <p style="\
                        color:#e8e8e8; \
                        font-size:14px; \
                        line-height:2; \
                        margin:0; \
                    ">\
                        <span style="color:#e57bab; font-weight:bold; font-size:15px;">三、</span>\
                        使用者因使用本功能所产生的一切行为及后果均由使用者本人承担全部责任。\
                        <span style="color:#f5a0c0;">「炽炽小手机」制作者不对使用者的任何行为承担任何直接或间接的法律责任。</span>\
                    </p>\
                </div>\
\
                <p style="\
                    color:#999; \
                    font-size:12px; \
                    margin:0 0 20px 0; \
                    line-height:1.6; \
                ">点击「我已阅读并同意」即表示您已充分理解并接受以上全部条款。</p>\
\
                <div style="display:flex; gap:12px; justify-content:center;">\
                    <button id="btnDisclaimerReject" style="\
                        flex:1; \
                        max-width:140px; \
                        padding:12px 0; \
                        border-radius:25px; \
                        border:1px solid rgba(229,123,171,0.4); \
                        background:transparent; \
                        color:#e57bab; \
                        font-size:14px; \
                        cursor:pointer; \
                        transition:all 0.2s; \
                    ">返回</button>\
                    <button id="btnDisclaimerAccept" style="\
                        flex:1.5; \
                        max-width:220px; \
                        padding:12px 0; \
                        border-radius:25px; \
                        border:none; \
                        background:linear-gradient(135deg, #e57bab, #c94b8c); \
                        color:#fff; \
                        font-size:14px; \
                        font-weight:bold; \
                        cursor:pointer; \
                        box-shadow:0 4px 15px rgba(229,123,171,0.4); \
                        transition:all 0.2s; \
                    ">我已阅读并同意</button>\
                </div>\
            </div>\
        ';
        document.body.appendChild(disclaimerOverlay);

    },

    bindEvents: function() {
        var self = this;

        var launcherBtn = document.getElementById('openRemoteBtn');
        if (launcherBtn) {
            launcherBtn.onclick = function() {
                // 每次打开遥控都先弹出免责声明
                self.showDisclaimer();
            };
        }

        // ===== Intiface 连接按钮 =====
        var intifaceBtn = document.getElementById('btnIntifaceConnect');
        if (intifaceBtn) {
            intifaceBtn.onclick = function() {
                self.connectViaIntiface();
            };
        }

        var closeBtn = document.getElementById('closeRemoteBtn');
        if (closeBtn) {
            closeBtn.onclick = function() {
                window.showPage('homeScreen');
            };
        }

        var scanBtn = document.getElementById('btnScanDevice');
        if (scanBtn) {
            scanBtn.onclick = function() {
                self.scanAndConnect();
            };
        }

        var virtualBtn = document.getElementById('btnVirtualMode');
        if (virtualBtn) {
            virtualBtn.onclick = function() {
                if (confirm('是否进入虚拟演示模式？\n(仅模拟界面无法控制真实硬件)')) {
                    self.enterVirtualMode();
                }
            };
        }

        // ===== 档位数量滑条 =====
        var gearSlider = document.getElementById('gearCountSlider');
        if (gearSlider) {
            gearSlider.oninput = function(e) {
                var g = parseInt(e.target.value);
                self.gearCount = g;
                var display = document.getElementById('gearCountDisplay');
                if (display) {
                    display.innerText = g === 0 ? '自动' : (g + ' 档 (每' + Math.round(100 / g) + '%一档)');
                }
            };
        }

        // ===== 测试震动按钮 =====
        var testBtn = document.getElementById('btnTestBuzz');
        if (testBtn) {
            testBtn.onclick = function() {
                self.showToast('🔔 发送测试震动...');
                console.log('[Test] 当前协议:', self.activeProtocol, '特征值:', self.characteristic ? self.characteristic.uuid : '无');
                self.setVibration(50);
                setTimeout(function() {
                    self.setVibration(0);
                    self.showToast('测试结束 — 如果没震动请切换协议重试');
                }, 500);
            };
        }

        // ===== 震动滑条（带档位吸附）=====
        var vibSlider = document.getElementById('vibSlider');
        if (vibSlider) {
            vibSlider.oninput = function(e) {
                var val = parseInt(e.target.value);
                val = self.snapToGear(val);
                e.target.value = val;
                document.getElementById('vibVal').innerText = val + '%';
                self.setVibration(val);
            };
        }

        // ===== 吮吸滑条（带档位吸附）=====
        var suctionSlider = document.getElementById('suctionSlider');
        if (suctionSlider) {
            suctionSlider.oninput = function(e) {
                var val = parseInt(e.target.value);
                val = self.snapToGear(val);
                e.target.value = val;
                document.getElementById('suctionVal').innerText = val + '%';
                self.setSuction(val);
            };
        }


        document.querySelectorAll('.pattern-btn').forEach(function(btn) {
            btn.onclick = function() {
                document.querySelectorAll('.pattern-btn').forEach(function(b) { b.classList.remove('active'); });
                btn.classList.add('active');
                self.setPattern(btn.dataset.pattern);
            };
        });

        var shareBtn = document.getElementById('btnShareControl');
        if (shareBtn) {
            shareBtn.onclick = function() {
                self.shareToQQ();
            };
        }

        // 手动协议切换
        var protocolSel = document.getElementById('protocolSelector');
        if (protocolSel) {
            protocolSel.onchange = function() {
                var val = protocolSel.value;
                if (val === '') {
                    self.activeProtocol = null;
                    document.getElementById('protocolStatusHint').innerText = '自动';
                    self.showToast('已切回自动模式');
                } else {
                    self.activeProtocol = val;
                    var proto = self.PROTOCOL_LIB[val];
                    document.getElementById('protocolStatusHint').innerText = proto ? proto.label : val;
                    self.showToast('已手动切换协议: ' + (proto ? proto.label : val));
                    
                    self.applyProtocolDefaults(); // 手动切换也应用档位

                    // 如果该协议有 init 握手就立即发送
                    if (proto && typeof proto.init === 'function') {
                        var initCmd = proto.init();
                        if (initCmd) {
                            self.safeWrite(initCmd).then(function() {
                                console.log('[Remote] 手动切换后发送握手:', Array.from(initCmd));
                            });
                        }
                    }
                }
            };
        }
    },
    // ================================================================
    //  免责声明弹窗
    // ================================================================
    showDisclaimer: function() {
        var self = this;
        var overlay = document.getElementById('remoteDisclaimerOverlay');
        if (!overlay) {
            // 如果弹窗DOM不存在直接进入（兜底）
            if (window.showPage) {
                window.showPage('remoteApp');
                setTimeout(function() {
                    var app = document.getElementById('remoteApp');
                    if (app) app.style.display = 'flex';
                }, 50);
            }
            return;
        }

        // 显示弹窗
        overlay.style.display = 'flex';

        // 「我已阅读并同意」按钮
        var acceptBtn = document.getElementById('btnDisclaimerAccept');
        if (acceptBtn) {
            acceptBtn.onclick = function() {
                overlay.style.display = 'none';
                // 用户同意后才打开遥控界面
                if (window.showPage) {
                    window.showPage('remoteApp');
                    setTimeout(function() {
                        var app = document.getElementById('remoteApp');
                        if (app) app.style.display = 'flex';
                    }, 50);
                }
            };
        }

        // 「返回」按钮
        var rejectBtn = document.getElementById('btnDisclaimerReject');
        if (rejectBtn) {
            rejectBtn.onclick = function() {
                overlay.style.display = 'none';
                // 不进入遥控界面回到主页
                if (window.showPage) {
                    window.showPage('homeScreen');
                }
            };
        }
    },

    // ================================================================
    //  品牌识别 (设备名 + UUID)
    // ================================================================
    identifyBrand: function(deviceName, foundServiceUUID) {
        var nameLower = (deviceName || '').toLowerCase();
        var uuidLower = (foundServiceUUID || '').toLowerCase();

        var genericUUIDs = [
            '0000ffe0-0000-1000-8000-00805f9b34fb',
            '0000fff0-0000-1000-8000-00805f9b34fb'
        ];

        for (var key in this.BRAND_DB) {
            if (!this.BRAND_DB.hasOwnProperty(key)) continue;
            var brand = this.BRAND_DB[key];

            // 按设备名匹配
            for (var i = 0; i < brand.namePatterns.length; i++) {
                if (nameLower.indexOf(brand.namePatterns[i].toLowerCase()) !== -1) {
                    console.log('🏷️ 品牌识别 (设备名): ' + brand.label + ' [关键词: ' + brand.namePatterns[i] + ']');
                    return key;
                }
            }

            // 按独占 UUID 匹配
            if (genericUUIDs.indexOf(uuidLower) === -1 && brand.serviceUUIDs) {
                for (var j = 0; j < brand.serviceUUIDs.length; j++) {
                    if (uuidLower === brand.serviceUUIDs[j]) {
                        console.log('🏷️ 品牌识别 (UUID): ' + brand.label);
                        return key;
                    }
                }
            }
        }

        console.log('⚠️ 设备名和UUID均未命中任何品牌');
        return null;
    },

    // ================================================================
    //  扫描连接
    // ================================================================
    scanAndConnect: async function() {
        // ===== iOS 检测 =====
        var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
                    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if (isIOS) {
            alert(
                '⚠️ iOS 系统不支持 Web Bluetooth\n\n' +
                '解决方案（任选其一）：\n' +
                '1. 在 App Store 搜索安装「Bluefy」浏览器用它打开本页面\n' +
                '2. 使用安卓手机的 Chrome 浏览器打开本页面\n' +
                '3. 使用电脑端 Chrome / Edge 浏览器'
            );
            return;
        }

        // ===== 蓝牙 API 检测 =====
        if (!navigator.bluetooth) {
            var isAndroid = /Android/i.test(navigator.userAgent);
            var isHTTPS = location.protocol === 'https:' ||
                          location.hostname === 'localhost' ||
                          location.hostname === '127.0.0.1' ||
                          location.protocol === 'file:';

            var msg = '您的浏览器不支持 Web Bluetooth API\n\n';

            if (!isHTTPS) {
                msg += '❌ 原因：当前不是 HTTPS 安全连接\n';
                msg += '当前协议: ' + location.protocol + '\n';
                msg += '蓝牙功能必须在 HTTPS 下使用\n\n';
            }
            
            // 检测是否在微信/QQ等Webview中（通常不支持蓝牙）
            var ua = navigator.userAgent.toLowerCase();
            var isWebview = ua.indexOf('micromessenger') !== -1 || ua.indexOf('qq/') !== -1;
            
            if (isWebview) {
                 msg += '⚠️ 检测到您在 微信/QQ 内置浏览器中运行\n';
                 msg += '内置浏览器通常屏蔽了蓝牙功能，请点击右上角「在浏览器打开」\n\n';
            }

            if (isAndroid) {
                msg += '📱 安卓手机请确认：\n';
                msg += '1. 使用 Chrome 85 以上版本\n';
                msg += '2. 地址栏输入 chrome://flags\n';
                msg += '3. 搜索 "Web Bluetooth" 确认已启用（Enabled）\n';
                msg += '4. 确认已授予网站蓝牙权限';
            } else {
                msg += '💻 请使用以下浏览器：\n';
                msg += '• 电脑：Chrome 或 Edge\n';
                msg += '• 安卓手机：Chrome\n';
                msg += '• iPhone：Bluefy 浏览器（App Store 下载）';
            }

            alert(msg);
            return;
        }

        try {
            this.updateStatus('connecting', '正在搜索设备...');

            var optionalServicesList = [
                '0000fff0-0000-1000-8000-00805f9b34fb',
                '0000ffe0-0000-1000-8000-00805f9b34fb',
                '0000ffe5-0000-1000-8000-00805f9b34fb',
                '0000fff5-0000-1000-8000-00805f9b34fb',
                '0000ffe1-0000-1000-8000-00805f9b34fb',
                '0000fff1-0000-1000-8000-00805f9b34fb',
                '78667579-7b48-43db-b8c5-7928a6b0a335',
                '45440001-0451-4000-b000-000000000000',
                '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
                '0000180a-0000-1000-8000-00805f9b34fb',
                'battery_service',
                'generic_access'
            ];

            console.log('[Remote] 请求蓝牙设备...');

            var device = await navigator.bluetooth.requestDevice({
                acceptAllDevices: true,
                optionalServices: optionalServicesList
            });

            this.device = device;
            this.device.addEventListener('gattserverdisconnected', this.onDisconnected.bind(this));

            console.log('📱 选中设备:', this.device.name || '(无名称)');

            this.characteristic = null;
            this.notifyChar = null;
            this.service = null;
            this.activeProtocol = null;
            this.detectedBrand = null;
            this.probeResponses = [];
            this._writeQueue = [];
            this._isWriting = false;

            this.updateStatus('connecting', '正在连接蓝牙...');
            this.server = await this.device.gatt.connect();

            this.updateStatus('connecting', '正在发现服务...');
            await new Promise(function(r) { setTimeout(r, 600); });
            await this.discoverServices();

            this.updateStatus('connecting', '正在探测协议...');
            await this.probeProtocols();

            this.isVirtual = false;
            var brandInfo = this.detectedBrand ? this.BRAND_DB[this.detectedBrand] : null;
            var brandLabel = brandInfo ? brandInfo.label : '未知品牌';
            var protoInfo = this.activeProtocol ? this.PROTOCOL_LIB[this.activeProtocol] : null;
            var protoLabel = protoInfo ? protoInfo.label : '待手动选择';
            var displayName = (this.device.name || '未知设备');

            this.updateStatus('connected', displayName);

            var brandTag = document.getElementById('remoteBrandTag');
            if (brandTag) {
                brandTag.style.display = 'inline-block';
                if (this.activeProtocol) {
                    brandTag.innerText = '✅ 品牌: ' + brandLabel + ' | 协议: ' + protoLabel;
                    brandTag.style.color = '#e57bab';
                } else {
                    brandTag.innerText = '⚠️ 品牌: ' + brandLabel + ' | 协议未锁定 请手动选择';
                    brandTag.style.color = '#e5a43b';
                }
            }

            var protocolSel = document.getElementById('protocolSelector');
            if (protocolSel && this.activeProtocol) {
                protocolSel.value = this.activeProtocol;
                document.getElementById('protocolStatusHint').innerText = protoLabel;
            }

            document.getElementById('remoteControlPanel').style.display = 'flex';

            // 连接反馈：短促震动
            if (this.activeProtocol) {
                this.showToast('✅ 连接成功！协议: ' + protoLabel);
                this.setVibration(15);
                var self = this;
                setTimeout(function() { self.setVibration(0); }, 600);
            } else {
                this.showToast('⚠️ 已连接但协议未锁定\n请手动切换协议并滑动测试');
            }

        } catch (error) {
            console.error('连接流程出错:', error);
            this.updateStatus('disconnected', '连接失败');

            if (error.name === 'NotFoundError' || error.name === 'SecurityError') {
                // 用户取消选择 不弹窗
            } else {
                alert(
                    '连接出错: ' + error.message + '\n\n' +
                    '排查建议:\n' +
                    '1. 确保使用 HTTPS 协议访问（当前: ' + location.protocol + '）\n' +
                    '2. 确保设备已开机且蓝牙指示灯闪烁\n' +
                    '3. 先关闭设备配套的官方 App（防止蓝牙被占用）\n' +
                    '4. 尝试关闭再重新打开设备蓝牙'
                );
            }
        }
    },


    // ================================================================
    //  服务发现 + 特征值获取
    // ================================================================
discoverServices: async function() {
    if (!this.server) return;

    var deviceName = this.device ? this.device.name : '';
    var self = this;

    // ★ 第一步：先通过设备名做品牌预识别拿到首选特征值UUID
    var preBrand = this.identifyBrand(deviceName, null);
    var brandInfo = preBrand ? this.BRAND_DB[preBrand] : null;
    var preferredWriteUUIDs = (brandInfo && brandInfo.writeCharUUIDs) ? brandInfo.writeCharUUIDs : [];
    var preferredNotifyUUIDs = (brandInfo && brandInfo.notifyCharUUIDs) ? brandInfo.notifyCharUUIDs : [];

    console.log('[Discovery] 预识别品牌:', preBrand || '未知');
    console.log('[Discovery] 首选写入UUID:', preferredWriteUUIDs);
    console.log('[Discovery] 首选通知UUID:', preferredNotifyUUIDs);

    // 收集所有品牌的服务UUID用于扫描
    var allServiceUUIDs = [];
    for (var key in this.BRAND_DB) {
        if (!this.BRAND_DB.hasOwnProperty(key)) continue;
        var brand = this.BRAND_DB[key];
        if (brand.serviceUUIDs) {
            for (var s = 0; s < brand.serviceUUIDs.length; s++) {
                if (allServiceUUIDs.indexOf(brand.serviceUUIDs[s]) === -1) {
                    allServiceUUIDs.push(brand.serviceUUIDs[s]);
                }
            }
        }
    }

    // 存储所有发现的特征值稍后按优先级选择
    var allFoundChars = []; // {service, char, serviceUUID, charUUID, canWrite, canWriteNoResp, canNotify}
    var foundServiceUUID = null;

    // ★ 第二步：扫描所有已知服务UUID
    for (var si = 0; si < allServiceUUIDs.length; si++) {
        try {
            var service = await this.server.getPrimaryService(allServiceUUIDs[si]);
            var chars = await service.getCharacteristics();
            for (var ci = 0; ci < chars.length; ci++) {
                var c = chars[ci];
                allFoundChars.push({
                    service: service,
                    char: c,
                    serviceUUID: allServiceUUIDs[si],
                    charUUID: c.uuid.toLowerCase(),
                    canWrite: c.properties.write === true,
                    canWriteNoResp: c.properties.writeWithoutResponse === true,
                    canNotify: c.properties.notify === true
                });
                console.log('[Discovery] 发现特征:', c.uuid,
                    '服务:', service.uuid,
                    'W:', c.properties.write,
                    'WnR:', c.properties.writeWithoutResponse,
                    'N:', c.properties.notify);
            }
        } catch (e) {
            // 服务不存在跳过
        }
    }

    // ★ 暴力全局扫描（如果品牌库UUID都没找到可写特征）
    var hasWritable = false;
    for (var fi = 0; fi < allFoundChars.length; fi++) {
        if (allFoundChars[fi].canWrite || allFoundChars[fi].canWriteNoResp) {
            hasWritable = true;
            break;
        }
    }

    if (!hasWritable) {
        console.log('[Discovery] 品牌库UUID未命中暴力扫描所有服务...');
        try {
            var services = await this.server.getPrimaryServices();
            for (var i = 0; i < services.length; i++) {
                var svc = services[i];
                try {
                    var allChars = await svc.getCharacteristics();
                    for (var j = 0; j < allChars.length; j++) {
                        var ch = allChars[j];
                        allFoundChars.push({
                            service: svc,
                            char: ch,
                            serviceUUID: svc.uuid,
                            charUUID: ch.uuid.toLowerCase(),
                            canWrite: ch.properties.write === true,
                            canWriteNoResp: ch.properties.writeWithoutResponse === true,
                            canNotify: ch.properties.notify === true
                        });
                        console.log('[Discovery-Brute] 发现特征:', ch.uuid,
                            '服务:', svc.uuid,
                            'W:', ch.properties.write,
                            'WnR:', ch.properties.writeWithoutResponse,
                            'N:', ch.properties.notify);
                    }
                } catch (err) {
                    console.warn('[Discovery] 跳过受保护服务:', svc.uuid);
                }
            }
        } catch (e) {
            console.error('[Discovery] 全局扫描失败:', e);
        }
    }

    // ★ 第三步：按优先级选择写入特征值
    // 优先级1：匹配品牌首选写入UUID
    for (var pw = 0; pw < preferredWriteUUIDs.length; pw++) {
        var targetUUID = preferredWriteUUIDs[pw].toLowerCase();
        for (var fi = 0; fi < allFoundChars.length; fi++) {
            var entry = allFoundChars[fi];
            if (entry.charUUID === targetUUID && (entry.canWrite || entry.canWriteNoResp)) {
                this.service = entry.service;
                this.characteristic = entry.char;
                foundServiceUUID = entry.serviceUUID;
                console.log('✅ [优先级1] 匹配品牌首选写入特征:', entry.charUUID, '服务:', entry.serviceUUID);
                break;
            }
        }
        if (this.characteristic) break;
    }

    // 优先级2：匹配通用已知写入UUID
    if (!this.characteristic) {
        var commonWriteUUIDs = [
            '0000ffe1-0000-1000-8000-00805f9b34fb',
            '0000fff2-0000-1000-8000-00805f9b34fb',
            '0000fff1-0000-1000-8000-00805f9b34fb',
            '0000ffe9-0000-1000-8000-00805f9b34fb'
        ];
        for (var cw = 0; cw < commonWriteUUIDs.length; cw++) {
            var targetUUID = commonWriteUUIDs[cw].toLowerCase();
            for (var fi = 0; fi < allFoundChars.length; fi++) {
                var entry = allFoundChars[fi];
                if (entry.charUUID === targetUUID && (entry.canWrite || entry.canWriteNoResp)) {
                    this.service = entry.service;
                    this.characteristic = entry.char;
                    foundServiceUUID = entry.serviceUUID;
                    console.log('✅ [优先级2] 匹配通用写入特征:', entry.charUUID, '服务:', entry.serviceUUID);
                    break;
                }
            }
            if (this.characteristic) break;
        }
    }

    // 优先级3：取第一个可写特征（兜底）
    if (!this.characteristic) {
        for (var fi = 0; fi < allFoundChars.length; fi++) {
            var entry = allFoundChars[fi];
            if (entry.canWrite || entry.canWriteNoResp) {
                this.service = entry.service;
                this.characteristic = entry.char;
                foundServiceUUID = entry.serviceUUID;
                console.log('⚠️ [优先级3-兜底] 使用第一个可写特征:', entry.charUUID, '服务:', entry.serviceUUID);
                break;
            }
        }
    }

    // ★ 第四步：按优先级选择通知特征值
    // 优先级1：匹配品牌首选通知UUID
    for (var pn = 0; pn < preferredNotifyUUIDs.length; pn++) {
        var targetUUID = preferredNotifyUUIDs[pn].toLowerCase();
        for (var fi = 0; fi < allFoundChars.length; fi++) {
            var entry = allFoundChars[fi];
            if (entry.charUUID === targetUUID && entry.canNotify) {
                this.notifyChar = entry.char;
                console.log('✅ 匹配品牌首选通知特征:', entry.charUUID);
                break;
            }
        }
        if (this.notifyChar) break;
    }

    // 优先级2：如果写入特征本身支持通知就用它
    if (!this.notifyChar && this.characteristic && this.characteristic.properties.notify) {
        this.notifyChar = this.characteristic;
        console.log('✅ 写入特征同时支持通知复用:', this.characteristic.uuid);
    }

    // 优先级3：取第一个支持通知的
    if (!this.notifyChar) {
        for (var fi = 0; fi < allFoundChars.length; fi++) {
            var entry = allFoundChars[fi];
            if (entry.canNotify) {
                this.notifyChar = entry.char;
                console.log('⚠️ 使用第一个通知特征:', entry.charUUID);
                break;
            }
        }
    }

    if (!this.characteristic) {
        throw new Error('未找到可写特征值 (No Writable Characteristic)\n共扫描到 ' + allFoundChars.length + ' 个特征值但没有可写的');
    }

    // 品牌识别（用最终确认的服务UUID）
    this.detectedBrand = this.identifyBrand(deviceName, foundServiceUUID);

    console.log('🏁 最终结果 — 品牌:', this.detectedBrand || '未知',
        '| 写入特征:', this.characteristic.uuid,
        '| 通知特征:', this.notifyChar ? this.notifyChar.uuid : '无',
        '| 服务:', foundServiceUUID);
},


    // 新增：自动应用协议默认档位
    applyProtocolDefaults: function() {
        if (!this.activeProtocol) return;
        var proto = this.PROTOCOL_LIB[this.activeProtocol];
        if (proto && proto.gearCount !== undefined) {
            this.gearCount = proto.gearCount;
            // 更新UI滑块和文字
            var slider = document.getElementById('gearCountSlider');
            if (slider) slider.value = this.gearCount;
            
            var display = document.getElementById('gearCountDisplay');
            if (display) {
                display.innerText = this.gearCount === 0 ? '自动' : (this.gearCount + ' 档 (每' + Math.round(100 / this.gearCount) + '%一档)');
            }
            console.log('⚙️ 已应用协议默认档位:', this.gearCount);
        }
    },

    // ================================================================
    //  协议自动探测 — 订阅 Notify 逐个发 init 看哪个有回应
    // ================================================================
    probeProtocols: async function() {
        var self = this;

        // 确定候选协议列表
        var candidates = [];
        if (this.detectedBrand && this.BRAND_DB[this.detectedBrand]) {
            candidates = this.BRAND_DB[this.detectedBrand].protocols.slice();
            console.log('[Probe] 品牌 ' + this.BRAND_DB[this.detectedBrand].label + ' 候选协议:', candidates);
        }

        // 如果没有候选就把全部协议都加进来
        if (candidates.length === 0) {
            for (var pk in this.PROTOCOL_LIB) {
                if (this.PROTOCOL_LIB.hasOwnProperty(pk)) {
                    candidates.push(pk);
                }
            }
            console.log('[Probe] 无品牌匹配使用全量协议列表 (' + candidates.length + ' 个)');
        }

        // 订阅 Notify
        var gotNotifyResponse = false;
        var respondedToProtocol = null;

        // 创建命名监听器以便探测完后移除（但保持 Notify 订阅不断开）
        var probeListener = function(event) {
            var value = event.target.value;
            var bytes = [];
            for (var i = 0; i < value.byteLength; i++) bytes.push(value.getUint8(i));
            console.log('[Probe] 收到设备回应:', bytes);
            gotNotifyResponse = true;
            self.probeResponses.push(bytes);
        };

        if (this.notifyChar) {
            try {
                await this.notifyChar.startNotifications();
                this.notifyChar.addEventListener('characteristicvaluechanged', probeListener);
                console.log('[Probe] Notify 订阅成功');
            } catch (e) {
                console.warn('[Probe] Notify 订阅失败:', e.message);
            }
        }


        // 逐个尝试发送 init 指令
        for (var idx = 0; idx < candidates.length; idx++) {
            var protoKey = candidates[idx];
            var proto = this.PROTOCOL_LIB[protoKey];
            if (!proto) continue;

            gotNotifyResponse = false;

            // 先发 init（如果有）
            if (typeof proto.init === 'function') {
                var initCmd = proto.init();
                if (initCmd) {
                    console.log('[Probe] 尝试 ' + proto.label + ' init:', Array.from(initCmd));
                    await this.safeWrite(initCmd);
                    await new Promise(function(r) { setTimeout(r, 300); });
                }
            }

            // 再发一条低强度震动指令（level=5 仅用于探测）
                        // ★ 如果协议有电机使能函数在探测时也发送使能
            if (typeof proto.enableVib === 'function') {
                var enableCmd = proto.enableVib();
                console.log('[Probe] 发送 ' + proto.label + ' 震动使能:', Array.from(enableCmd));
                await this.safeWrite(enableCmd);
                await new Promise(function(r) { setTimeout(r, 150); });
            }
            if (typeof proto.enableSuc === 'function') {
                var enableSucCmd = proto.enableSuc();
                console.log('[Probe] 发送 ' + proto.label + ' 吮吸使能:', Array.from(enableSucCmd));
                await this.safeWrite(enableSucCmd);
                await new Promise(function(r) { setTimeout(r, 150); });
            }

            if (typeof proto.vibrate === 'function') {
                var testCmd = proto.vibrate(5);
                if (testCmd instanceof Uint8Array) {
                    console.log('[Probe] 尝试 ' + proto.label + ' vibrate(5):', Array.from(testCmd));
                    await this.safeWrite(testCmd);
                } else if (Array.isArray(testCmd)) {
                    console.log('[Probe] 尝试 ' + proto.label + ' vibrate(5) [多包]:', testCmd.length);
                    for (var c = 0; c < testCmd.length; c++) {
                        await this.safeWrite(testCmd[c]);
                        await new Promise(function(r) { setTimeout(r, 30); });
                    }
                }
                await new Promise(function(r) { setTimeout(r, 400); });
            }

            // 发一条停止指令
            if (typeof proto.vibrate === 'function') {
                var stopCmd = proto.vibrate(0);
                if (stopCmd instanceof Uint8Array) {
                    await this.safeWrite(stopCmd);
                } else if (Array.isArray(stopCmd)) {
                    for (var c = 0; c < stopCmd.length; c++) await this.safeWrite(stopCmd[c]);
                }
            }
            if (typeof proto.suction === 'function') {
                var stopSuction = proto.suction(0);
                if (stopSuction instanceof Uint8Array) {
                    await this.safeWrite(stopSuction);
                } else if (Array.isArray(stopSuction)) {
                    for (var c = 0; c < stopSuction.length; c++) await this.safeWrite(stopSuction[c]);
                }
            }

            await new Promise(function(r) { setTimeout(r, 200); });

            if (gotNotifyResponse) {
                respondedToProtocol = protoKey;
                console.log('🎯 [Probe] 协议 ' + proto.label + ' 收到设备回应！锁定此协议');
                break;
            }
        }

        if (respondedToProtocol) {
            this.activeProtocol = respondedToProtocol;
            console.log('✅ [Probe] 自动锁定协议:', this.PROTOCOL_LIB[respondedToProtocol].label);
            this.applyProtocolDefaults(); // 应用默认档位
        } else {
            // 没有收到任何 Notify 回应
            // 使用候选列表中第一个作为默认（但提示用户手动切换）
            if (candidates.length > 0) {
                this.activeProtocol = candidates[0];
                console.log('⚠️ [Probe] 无设备回应默认使用第一候选:', this.PROTOCOL_LIB[candidates[0]].label);
                console.log('⚠️ [Probe] 建议用户手动切换协议测试');
                this.applyProtocolDefaults(); // 尝试应用候选协议的默认档位
            }
        }
        // 探测完毕：移除探测专用监听器但保持 Notify 订阅不断开
        // （QH-SX 等芯片要求 Notify 保持订阅状态否则不执行写入命令）
        if (this.notifyChar) {
            this.notifyChar.removeEventListener('characteristicvaluechanged', probeListener);
            console.log('[Probe] 已移除探测监听器，Notify 保持订阅');
        }

    },

    // ================================================================
    //  安全写入
    // ================================================================
    safeWrite: async function(buffer) {
        var self = this;
        return new Promise(function(resolve) {
            self._writeQueue.push({ buffer: buffer, resolve: resolve });
            self._processWriteQueue();
        });
    },

_processWriteQueue: async function() {
    if (this._isWriting || this._writeQueue.length === 0) return;
    this._isWriting = true;

    var task = this._writeQueue.shift();

    try {
        if (!this.characteristic) {
            console.warn('[safeWrite] 无特征值跳过写入');
            task.resolve();
            this._isWriting = false;
            this._processWriteQueue();
            return;
        }

        var wrote = false;
        var props = this.characteristic.properties;

        // ★ FIX: 根据特征值的 properties 声明来决定用哪种写入方式
        // 优先用 writeWithoutResponse（延迟更低适合实时控制）
        // 但只在设备声明支持时才用避免触发 GATT 错误

        // 方式1: writeWithoutResponse（设备声明支持时优先使用）
        if (props.writeWithoutResponse) {
            try {
                await this.characteristic.writeValueWithoutResponse(task.buffer);
                wrote = true;
            } catch (e1) {
                console.warn('[safeWrite] writeWithoutResponse 失败:', e1.message);
            }
        }

        // 方式2: writeWithResponse（设备声明支持 write 时使用）
        if (!wrote && props.write) {
            try {
                await this.characteristic.writeValueWithResponse(task.buffer);
                wrote = true;
            } catch (e2) {
                console.warn('[safeWrite] writeValueWithResponse 失败:', e2.message);
            }
        }

        // 方式3: 不管设备声明如何强制尝试（某些芯片声明不准确）
        if (!wrote) {
            try {
                if (this.characteristic.writeValueWithoutResponse) {
                    await this.characteristic.writeValueWithoutResponse(task.buffer);
                    wrote = true;
                }
            } catch (e3) {
                // 静默
            }
        }
        if (!wrote) {
            try {
                if (this.characteristic.writeValueWithResponse) {
                    await this.characteristic.writeValueWithResponse(task.buffer);
                    wrote = true;
                }
            } catch (e4) {
                // 静默
            }
        }

        // 方式4: 传统 writeValue（兼容旧浏览器）
        if (!wrote) {
            try {
                await this.characteristic.writeValue(task.buffer);
                wrote = true;
            } catch (e5) {
                console.error('[safeWrite] ❌ 所有写入方式均失败:', e5.message);
                console.error('[safeWrite] 特征值:', this.characteristic.uuid);
                console.error('[safeWrite] 数据:', Array.from(new Uint8Array(task.buffer.buffer || task.buffer)));
                console.error('[safeWrite] 属性 — write:', props.write,
                    'writeWithoutResponse:', props.writeWithoutResponse);
            }
        }

        if (wrote) {
            var bytes = Array.from(new Uint8Array(task.buffer.buffer || task.buffer));
            console.log('[safeWrite] ✅ 写入成功:', bytes.map(function(b){ return '0x' + b.toString(16).toUpperCase().padStart(2,'0'); }).join(' '));
        }

        task.resolve();

    } catch (e) {
        console.error('[safeWrite] 未知错误:', e);
        task.resolve();
    }

    this._isWriting = false;

    // 写入间隔 30ms（从20提高到30，给蓝牙芯片更多处理时间）
    var self = this;
    setTimeout(function() { self._processWriteQueue(); }, 30);
},




    // ================================================================
    //  获取当前生效的协议对象
    // ================================================================
        // 档位吸附：根据用户设定的档位数量把百分比吸附到最近的档位
    snapToGear: function(pct) {
        if (!this.gearCount || this.gearCount <= 0) return pct; // 不限档 直接透传
        if (pct <= 0) return 0;
        var step = 100 / this.gearCount;
        var gear = Math.round(pct / step);
        gear = Math.max(0, Math.min(this.gearCount, gear));
        return Math.round(gear * step);
    },

    getProtocol: function() {
        if (this.activeProtocol && this.PROTOCOL_LIB[this.activeProtocol]) {
            return this.PROTOCOL_LIB[this.activeProtocol];
        }
        return null;
    },

    // ================================================================
    //  震动控制
    // ================================================================
    setVibration: async function(level) {
        this.currentIntensity = level;
        console.log('[Remote] 设置震动: ' + level + '%');

        // ===== Intiface 模式 =====
        if (this.connectionMode === 'intiface' && this.intifaceDevice) {
            try {
                var dev = this.intifaceDevice;
                var bp = window.buttplug;

                if (dev.vibrateAttributes && dev.vibrateAttributes.length > 0) {
                    // 有震动能力 → 直接调用 vibrate
                    await dev.vibrate(level / 100);
                } else if (dev.messageAttributes && dev.messageAttributes.ScalarCmd) {
                    // 兜底：使用 ScalarCmd
                    var attrs = dev.messageAttributes.ScalarCmd;
                    for (var i = 0; i < attrs.length; i++) {
                        if (attrs[i].ActuatorType === 'Vibrate') {
                            var cmd = new bp.ScalarSubcommand(attrs[i].Index, level / 100, 'Vibrate');
                            await dev.scalar(cmd);
                        }
                    }
                }
            } catch(e) {
                console.error('[Intiface] vibrate error:', e);
            }
            return;
        }

        // ===== 直连 BLE 模式（原有逻辑保持不变）=====
        if (this.isVirtual || !this.characteristic) return;

        var proto = this.getProtocol();

        if (proto && typeof proto.vibrate === 'function') {
            if (typeof proto.enableVib === 'function') {
                var enableCmd = proto.enableVib();
                console.log('[Remote] 发送震动使能:', Array.from(enableCmd));
                await this.safeWrite(enableCmd);
                await new Promise(function(r) { setTimeout(r, 50); });
            }
            var cmds = proto.vibrate(level);
            if (cmds instanceof Uint8Array) {
                console.log('[Remote] 使用 ' + proto.label + ' 震动:', Array.from(cmds));
                await this.safeWrite(cmds);
            } else if (Array.isArray(cmds)) {
                for (var i = 0; i < cmds.length; i++) {
                    console.log('[Remote] 使用 ' + proto.label + ' 组合包[' + i + ']:', Array.from(cmds[i]));
                    await this.safeWrite(cmds[i]);
                    await new Promise(function(r) { setTimeout(r, 25); });
                }
            }
        } else {
            console.log('[Remote] 无锁定协议执行全协议轮询震动...');
            await this._fallbackVibrate(level);
        }
    },


    // ================================================================
    //  吮吸控制
    // ================================================================
    setSuction: async function(level) {
        this.currentSuction = level;
        console.log('[Remote] 设置吮吸: ' + level + '%');

        // ===== Intiface 模式 =====
        if (this.connectionMode === 'intiface' && this.intifaceDevice) {
            try {
                var dev = this.intifaceDevice;
                var bp = window.buttplug;

                if (dev.oscillateAttributes && dev.oscillateAttributes.length > 0) {
                    // 有脉动/吮吸能力 → 用 oscillate
                    await dev.oscillate(level / 100);
                } else if (dev.vibrateAttributes && dev.vibrateAttributes.length > 1) {
                    // 没有 oscillate 但有第二个震动马达 → 用第二马达模拟
                    var attrs = dev.vibrateAttributes;
                    var cmd = new bp.ScalarSubcommand(attrs[1].Index, level / 100, 'Vibrate');
                    await dev.scalar(cmd);
                } else if (dev.rotateAttributes && dev.rotateAttributes.length > 0) {
                    // 有旋转能力 → 用 rotate 模拟
                    await dev.rotate(level / 100, true);
                }
            } catch(e) {
                console.error('[Intiface] suction/oscillate error:', e);
            }
            return;
        }

        // ===== 直连 BLE 模式（原有逻辑保持不变）=====
        if (this.isVirtual || !this.characteristic) return;

        var proto = this.getProtocol();

        if (proto && typeof proto.suction === 'function') {
            if (typeof proto.enableSuc === 'function') {
                var enableCmd = proto.enableSuc();
                console.log('[Remote] 发送吮吸使能:', Array.from(enableCmd));
                await this.safeWrite(enableCmd);
                await new Promise(function(r) { setTimeout(r, 50); });
            }
            var cmds = proto.suction(level);
            if (cmds instanceof Uint8Array) {
                console.log('[Remote] 使用 ' + proto.label + ' 吮吸:', Array.from(cmds));
                await this.safeWrite(cmds);
            } else if (Array.isArray(cmds)) {
                for (var i = 0; i < cmds.length; i++) {
                    console.log('[Remote] 使用 ' + proto.label + ' 组合包[' + i + ']:', Array.from(cmds[i]));
                    await this.safeWrite(cmds[i]);
                    await new Promise(function(r) { setTimeout(r, 25); });
                }
            }
        } else {
            console.log('[Remote] 无锁定协议执行全协议轮询吮吸...');
            await this._fallbackSuction(level);
        }
    },



    // ================================================================
    //  轮询所有协议的震动指令
    // ================================================================
    _fallbackVibrate: async function(level) {
        var delay = function() { return new Promise(function(r) { setTimeout(r, 30); }); };

        for (var pk in this.PROTOCOL_LIB) {
            if (!this.PROTOCOL_LIB.hasOwnProperty(pk)) continue;
            var proto = this.PROTOCOL_LIB[pk];
            if (typeof proto.vibrate === 'function') {
                try {
                    var cmd = proto.vibrate(level);
                    await this.safeWrite(cmd);
                    await delay();
                } catch (e) {
                    // 忽略
                }
            }
        }

        // 额外通用格式
        var safeLv = level > 100 ? 100 : level;
        await this.safeWrite(new Uint8Array([safeLv]));
        await delay();
        await this.safeWrite(new Uint8Array([0x01, safeLv]));
        await delay();
        await this.safeWrite(new Uint8Array([0x00, safeLv]));
    },

    // ================================================================
    //  轮询所有协议的吮吸指令
    // ================================================================
    _fallbackSuction: async function(level) {
        var delay = function() { return new Promise(function(r) { setTimeout(r, 30); }); };

        for (var pk in this.PROTOCOL_LIB) {
            if (!this.PROTOCOL_LIB.hasOwnProperty(pk)) continue;
            var proto = this.PROTOCOL_LIB[pk];
            if (typeof proto.suction === 'function') {
                try {
                    var cmd = proto.suction(level);
                    await this.safeWrite(cmd);
                    await delay();
                } catch (e) {
                    // 忽略
                }
            }
        }

        var safeLv = level > 100 ? 100 : level;
        await this.safeWrite(new Uint8Array([0x02, safeLv]));
    },

    // ================================================================
    //  断开连接
    // ================================================================
    onDisconnected: function() {
        // 重置 Intiface 状态
        this.connectionMode = 'ble';
        this.intifaceDevice = null;
        if (this.intifaceClient) {
            try { this.intifaceClient.disconnect(); } catch(e) {}
            this.intifaceClient = null;
        }

        // 原有重置逻辑
        this.detectedBrand = null;
        this.activeProtocol = null;
        this.notifyChar = null;
        this.probeResponses = [];
        this._writeQueue = [];
        this._isWriting = false;

        this.updateStatus('disconnected', '设备已断开');
        document.getElementById('remoteControlPanel').style.display = 'none';

        var brandTag = document.getElementById('remoteBrandTag');
        if (brandTag) brandTag.style.display = 'none';

        var protocolSel = document.getElementById('protocolSelector');
        if (protocolSel) protocolSel.value = '';

        var protocolHint = document.getElementById('protocolStatusHint');
        if (protocolHint) protocolHint.innerText = '自动';

        // 恢复协议选择器显示
        var protoBox = document.getElementById('protocolSelectorBox');
        if (protoBox) protoBox.style.display = '';

        this.showToast('❌ 设备已断开');
    },

    // ================================================================
    //  虚拟模式
    // ================================================================
    enterVirtualMode: function() {
        this.isVirtual = true;
        this.detectedBrand = 'svakom_new';
        this.activeProtocol = 'svakom_v2';
        this.updateStatus('connected', '虚拟设备 (演示中)');
        document.getElementById('remoteControlPanel').style.display = 'flex';
        var brandTag = document.getElementById('remoteBrandTag');
        if (brandTag) {
            brandTag.style.display = 'inline-block';
            brandTag.innerText = '🎭 演示模式 (Svakom v2 协议模拟)';
            brandTag.style.color = '#e57bab';
        }
        var protocolSel = document.getElementById('protocolSelector');
        if (protocolSel) protocolSel.value = 'svakom_v2';
        var protocolHint = document.getElementById('protocolStatusHint');
        if (protocolHint) protocolHint.innerText = 'Svakom 新款 v2';
        this.showToast('已进入虚拟演示模式');
    },

    // ================================================================
    //  状态更新
    // ================================================================
    updateStatus: function(state, text) {
        var icon = document.getElementById('remoteStatusIcon');
        var label = document.getElementById('remoteStatusText');
        var name = document.getElementById('remoteDeviceName');

        if (!icon || !label || !name) return;

        if (state === 'connected') {
            icon.className = 'status-icon connected';
            label.className = 'status-text connected';
            label.innerText = '已连接';
            name.innerText = text;
            var scanBtn = document.getElementById('btnScanDevice');
            var virtualBtn = document.getElementById('btnVirtualMode');
            if (scanBtn) scanBtn.style.display = 'none';
            if (virtualBtn) virtualBtn.style.display = 'none';
        } else if (state === 'connecting') {
            icon.className = 'status-icon';
            label.className = 'status-text';
            label.innerText = '连接中...';
            name.innerText = text;
        } else {
            icon.className = 'status-icon';
            label.className = 'status-text';
            label.innerText = '未连接设备';
            name.innerText = '点击下方按钮搜索附近的玩具';
            var scanBtn2 = document.getElementById('btnScanDevice');
            var virtualBtn2 = document.getElementById('btnVirtualMode');
            if (scanBtn2) scanBtn2.style.display = 'inline-block';
            if (virtualBtn2) virtualBtn2.style.display = 'block';
        }
    },

    // ================================================================
    //  脉冲模式
    // ================================================================
    setPattern: function(pattern) {
        // 先清除之前的定时器
        if (this.pulseTimer) {
            clearInterval(this.pulseTimer);
            this.pulseTimer = null;
        }

        this.showToast('已切换模式: ' + pattern);

        if (pattern === 'pulse') {
            this.pulseLoop();
        } else if (pattern === 'wave') {
            this.waveLoop();
        } else if (pattern === 'fireworks') {
            this.fireworksLoop();
        }
    },

    pulseLoop: function() {
        if (this.pulseTimer) clearInterval(this.pulseTimer);
        var self = this;
        var up = true;
        var val = 10;
        this.pulseTimer = setInterval(function() {
            if (up) val += 10; else val -= 10;
            if (val >= 100) up = false;
            if (val <= 10) up = true;
            self.setVibration(val);
            var slider = document.getElementById('vibSlider');
            if (slider) {
                slider.value = val;
                document.getElementById('vibVal').innerText = val + '%';
            }
        }, 200);

        setTimeout(function() {
            clearInterval(self.pulseTimer);
            self.pulseTimer = null;
            self.setVibration(0);
            var slider = document.getElementById('vibSlider');
            if (slider) { slider.value = 0; document.getElementById('vibVal').innerText = '0%'; }
        }, 5000);
    },

    waveLoop: function() {
        if (this.pulseTimer) clearInterval(this.pulseTimer);
        var self = this;
        var val = 0;
        var step = 5;
        this.pulseTimer = setInterval(function() {
            val += step;
            if (val >= 80) step = -5;
            if (val <= 0) step = 5;
            var v = Math.max(0, val);
            var s = Math.max(0, Math.min(100, val + 20));
            self.setVibration(v);
            self.setSuction(s);
            var vSlider = document.getElementById('vibSlider');
            var sSlider = document.getElementById('suctionSlider');
            if (vSlider) { vSlider.value = v; document.getElementById('vibVal').innerText = v + '%'; }
            if (sSlider) { sSlider.value = s; document.getElementById('suctionVal').innerText = s + '%'; }
        }, 300);

        setTimeout(function() {
            clearInterval(self.pulseTimer);
            self.pulseTimer = null;
            self.setVibration(0);
            self.setSuction(0);
            var vSlider = document.getElementById('vibSlider');
            var sSlider = document.getElementById('suctionSlider');
            if (vSlider) { vSlider.value = 0; document.getElementById('vibVal').innerText = '0%'; }
            if (sSlider) { sSlider.value = 0; document.getElementById('suctionVal').innerText = '0%'; }
        }, 6000);
    },

    fireworksLoop: function() {
        if (this.pulseTimer) clearInterval(this.pulseTimer);
        var self = this;
        var count = 0;
        this.pulseTimer = setInterval(function() {
            var burstV = Math.floor(Math.random() * 100);
            var burstS = Math.floor(Math.random() * 100);
            self.setVibration(burstV);
            self.setSuction(burstS);
            var vSlider = document.getElementById('vibSlider');
            var sSlider = document.getElementById('suctionSlider');
            if (vSlider) { vSlider.value = burstV; document.getElementById('vibVal').innerText = burstV + '%'; }
            if (sSlider) { sSlider.value = burstS; document.getElementById('suctionVal').innerText = burstS + '%'; }
            count++;
            if (count > 20) {
                clearInterval(self.pulseTimer);
                self.pulseTimer = null;
                self.setVibration(0);
                self.setSuction(0);
                if (vSlider) { vSlider.value = 0; document.getElementById('vibVal').innerText = '0%'; }
                if (sSlider) { sSlider.value = 0; document.getElementById('suctionVal').innerText = '0%'; }
            }
        }, 250);
    },

    // ================================================================
    //  分享控制权
    // ================================================================
    shareToQQ: function() {
        if (window.QQApp) {
            var currentChatId = window.QQApp.currentChatId;
            if (!currentChatId) {
                this.showToast('请先在后台打开一个 QQ 聊天窗口');
                return;
            }

            var deviceName = this.device ? this.device.name : (this.isVirtual ? '虚拟演示设备' : '未知设备');
            var brandInfo = this.detectedBrand ? this.BRAND_DB[this.detectedBrand] : null;
            var brandLabel = brandInfo ? brandInfo.label : '通用';
            var protoInfo = this.activeProtocol ? this.PROTOCOL_LIB[this.activeProtocol] : null;
            var protoLabel = protoInfo ? protoInfo.label : '未知';

            var store = window.QQApp.store;
            store.update(function(d) {
                if (!d.messages[currentChatId]) d.messages[currentChatId] = [];
                d.messages[currentChatId].push({
                    id: Date.now(),
                    senderId: 'user',
                    senderName: d.user.name,
                    content: '[系统] 已连接玩具: ' + deviceName + ' (' + brandLabel + ' / ' + protoLabel + ')，控制权已移交。',
                    type: 'system_card',
                    subType: 'toy_control',
                    data: {
                        name: deviceName,
                        brand: brandLabel,
                        protocol: protoLabel,
                        status: 'connected'
                    },
                    timestamp: Date.now(),
                    status: 'normal'
                });
            });

            if (window.QQApp.renderMessages) window.QQApp.renderMessages();

            window.RemoteApp.aiControlActive = true;
            window.RemoteApp.aiControlTarget = currentChatId;

            this.showToast('✨ 控制权已发送给当前聊天的角色！');
            setTimeout(function() {
                if (window.showPage) window.showPage('qqApp');
                if (window.QQApp && typeof window.QQApp.renderMessages === 'function') {
                    window.QQApp.renderMessages('force');
                    setTimeout(function() {
                        window.QQApp.handleAIResponse();
                    }, 500);
                }
            }, 1500);

        } else {
            this.showToast('未找到 QQ 应用');
        }
    },

    // ================================================================
    //  Toast
    // ================================================================
    showToast: function(msg) {
        var div = document.createElement('div');
        div.className = 'remote-toast';
        div.innerText = msg;
        document.body.appendChild(div);
        setTimeout(function() { div.remove(); }, 2500);
    }
};

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
        if (window.RemoteApp) {
            window.RemoteApp.init();
        }
    }, 500);
});
// ================================================================
//  RemoteAIControl — AI聊天驱动设备控制模块 V1.0
//  解析AI回复中 <device> 标签内的指令调用 RemoteApp 执行
//  支持: VIBRATE / SUCTION / ROTATE
//  支持: 单值 / 变速模式(pattern+interval) / 循环(loop)
// ================================================================
window.RemoteAIControl = {

    // ----- 内部状态 -----
    _patternTimers: [],        // 活跃的变速模式定时器
    _sequenceTimer: null,      // 顺序执行定时器
    _lastProcessedId: null,    // 上次处理的消息ID(防重复)
    _active: false,            // 是否激活AI控制

    // ================================================================
    //  初始化
    // ================================================================
    init: function() {
        this._active = true;
        console.log('[AIControl] AI设备控制模块已初始化');
    },

    // ================================================================
    //  核心入口：处理一条AI消息的完整文本
    //  在你的聊天系统收到AI回复时调用此函数即可
    //  示例: RemoteAIControl.processAIMessage(aiReplyText, messageId)
    // ================================================================
    processAIMessage: function(fullText, messageId) {
        // 检查 RemoteApp 是否已连接设备
        if (!window.RemoteApp) return;
        if (!window.RemoteApp.device && !window.RemoteApp.isVirtual) return;

        // 防止同一条消息重复处理
        if (messageId && messageId === this._lastProcessedId) return;
        if (messageId) this._lastProcessedId = messageId;

        // 先停止之前正在执行的模式
        this.stopAll();

        // ===== 第1步: 提取所有 <device>...</device> 标签内容 =====
        var deviceBlocks = [];
        var deviceRegex = /<device>([\s\S]*?)<\/device>/gi;
        var match;
        while ((match = deviceRegex.exec(fullText)) !== null) {
            deviceBlocks.push(match[1]);
        }

        // 如果没有 <device> 标签也尝试直接在全文中查找指令
        if (deviceBlocks.length === 0) {
            deviceBlocks.push(fullText);
        }

        // ===== 第2步: 逐块解析指令 =====
        var allCommands = [];
        for (var b = 0; b < deviceBlocks.length; b++) {
            var cmds = this._parseBlock(deviceBlocks[b]);
            allCommands = allCommands.concat(cmds);
        }

        if (allCommands.length === 0) return;

        console.log('[AIControl] 共解析到 ' + allCommands.length + ' 条设备指令');

        // ===== 第3步: 顺序执行 =====
        this._executeSequence(allCommands);
    },

    // ================================================================
    //  解析一个文本块中的所有指令
    //  返回: [{type, value, index}, ...]
    // ================================================================
    _parseBlock: function(text) {
        var commands = [];
        var m;

        // ---------- VIBRATE 变速模式 ----------
        var vibPatternRe = /"VIBRATE"\s*:\s*(\{[\s\S]*?\})/gi;
        while ((m = vibPatternRe.exec(text)) !== null) {
            try {
                // 修复JSON: 将可能的单引号替换为双引号
                var jsonStr = m[1].replace(/'/g, '"');
                var obj = JSON.parse(jsonStr);
                if (obj.pattern && Array.isArray(obj.pattern)) {
                    commands.push({
                        type: 'VIBRATE_PATTERN',
                        value: obj,
                        index: m.index,
                        length: m[0].length
                    });
                }
            } catch(e) {
                console.warn('[AIControl] VIBRATE pattern JSON解析失败:', e.message);
            }
        }

        // ---------- VIBRATE 单值 ----------
        var vibSingleRe = /"VIBRATE"\s*:\s*(\d+)/gi;
        while ((m = vibSingleRe.exec(text)) !== null) {
            // 检查这个位置是否已被pattern捕获
            if (!this._isIndexCaptured(commands, m.index)) {
                commands.push({
                    type: 'VIBRATE',
                    value: parseInt(m[1], 10),
                    index: m.index,
                    length: m[0].length
                });
            }
        }

        // ---------- SUCTION 变速模式 ----------
        var sucPatternRe = /"SUCTION"\s*:\s*(\{[\s\S]*?\})/gi;
        while ((m = sucPatternRe.exec(text)) !== null) {
            try {
                var jsonStr = m[1].replace(/'/g, '"');
                var obj = JSON.parse(jsonStr);
                if (obj.pattern && Array.isArray(obj.pattern)) {
                    commands.push({
                        type: 'SUCTION_PATTERN',
                        value: obj,
                        index: m.index,
                        length: m[0].length
                    });
                }
            } catch(e) {
                console.warn('[AIControl] SUCTION pattern JSON解析失败:', e.message);
            }
        }

        // ---------- SUCTION 单值 ----------
        var sucSingleRe = /"SUCTION"\s*:\s*(\d+)/gi;
        while ((m = sucSingleRe.exec(text)) !== null) {
            if (!this._isIndexCaptured(commands, m.index)) {
                commands.push({
                    type: 'SUCTION',
                    value: parseInt(m[1], 10),
                    index: m.index,
                    length: m[0].length
                });
            }
        }

        // ---------- ROTATE 单值 ----------
        var rotSingleRe = /"ROTATE"\s*:\s*(\d+)/gi;
        while ((m = rotSingleRe.exec(text)) !== null) {
            if (!this._isIndexCaptured(commands, m.index)) {
                commands.push({
                    type: 'ROTATE',
                    value: parseInt(m[1], 10),
                    index: m.index,
                    length: m[0].length
                });
            }
        }

        // ---------- ROTATE 变速模式 ----------
        var rotPatternRe = /"ROTATE"\s*:\s*(\{[\s\S]*?\})/gi;
        while ((m = rotPatternRe.exec(text)) !== null) {
            try {
                var jsonStr = m[1].replace(/'/g, '"');
                var obj = JSON.parse(jsonStr);
                if (obj.pattern && Array.isArray(obj.pattern)) {
                    commands.push({
                        type: 'ROTATE_PATTERN',
                        value: obj,
                        index: m.index,
                        length: m[0].length
                    });
                }
            } catch(e) {}
        }

        // 按文本位置排序(确保顺序执行)
        commands.sort(function(a, b) { return a.index - b.index; });

        return commands;
    },

    // 检查某个位置是否已被之前的指令覆盖
    _isIndexCaptured: function(commands, index) {
        for (var i = 0; i < commands.length; i++) {
            var c = commands[i];
            if (index >= c.index && index < c.index + c.length) {
                return true;
            }
        }
        return false;
    },

    // ================================================================
    //  顺序执行指令列表
    // ================================================================
    _executeSequence: function(commands) {
        var self = this;
        var i = 0;

        function next() {
            if (i >= commands.length) return;
            var cmd = commands[i];
            i++;
            self._executeCommand(cmd);

            // 如果还有下一条指令间隔300ms再执行
            if (i < commands.length) {
                self._sequenceTimer = setTimeout(next, 300);
            }
        }

        next();
    },

    // ================================================================
    //  执行单条指令
    // ================================================================
    _executeCommand: function(cmd) {
        console.log('[AIControl] 执行:', cmd.type, JSON.stringify(cmd.value));

        switch (cmd.type) {
            case 'VIBRATE':
                this._doVibrate(cmd.value);
                break;
            case 'VIBRATE_PATTERN':
                this._doVibratePattern(cmd.value);
                break;
            case 'SUCTION':
                this._doSuction(cmd.value);
                break;
            case 'SUCTION_PATTERN':
                this._doSuctionPattern(cmd.value);
                break;
            case 'ROTATE':
                this._doRotate(cmd.value);
                break;
            case 'ROTATE_PATTERN':
                this._doRotatePattern(cmd.value);
                break;
        }
    },

    // ================================================================
    //  震动 — 单值
    // ================================================================
    _doVibrate: function(pct) {
        var val = Math.max(0, Math.min(100, pct));
        window.RemoteApp.setVibration(val);
        this._updateSlider('vibSlider', 'vibVal', val);
    },

    // ================================================================
    //  震动 — 变速模式
    // ================================================================
    _doVibratePattern: function(obj) {
        this._runPattern('vibrate', obj.pattern, obj.interval, obj.loop);
    },

    // ================================================================
    //  吮吸 — 单值
    // ================================================================
    _doSuction: function(pct) {
        var val = Math.max(0, Math.min(100, pct));
        window.RemoteApp.setSuction(val);
        this._updateSlider('suctionSlider', 'suctionVal', val);
    },

    // ================================================================
    //  吮吸 — 变速模式
    // ================================================================
    _doSuctionPattern: function(obj) {
        this._runPattern('suction', obj.pattern, obj.interval, obj.loop);
    },

    // ================================================================
    //  旋转 — 单值
    // ================================================================
    _doRotate: function(pct) {
        var val = Math.max(0, Math.min(100, pct));
        this._sendRotateRaw(val);
    },

    // ================================================================
    //  旋转 — 变速模式
    // ================================================================
    _doRotatePattern: function(obj) {
        this._runPattern('rotate', obj.pattern, obj.interval, obj.loop);
    },

    // ================================================================
    //  底层旋转写入(调用协议库的rotate函数)
    // ================================================================
    _sendRotateRaw: function(pct) {
        var proto = window.RemoteApp.getProtocol();
        if (proto && typeof proto.rotate === 'function') {
            var cmd = proto.rotate(pct);
            if (cmd) {
                window.RemoteApp.safeWrite(cmd);
            }
        } else {
            console.log('[AIControl] 当前协议不支持旋转忽略');
        }
    },

    // ================================================================
    //  通用变速模式执行器
    //  type: 'vibrate' | 'suction' | 'rotate'
    //  pattern: [20, 40, 60, ...]       — 每一步的强度(0-100)
    //  intervals: 1000 或 [1000, 500, ...] — 每步停留时间(ms)
    //  loopCount: 数字 或 undefined       — 循环次数(不填=无限)
    // ================================================================
    _runPattern: function(type, pattern, intervals, loopCount) {
        var self = this;

        // 确定控制函数和UI元素
        var setFn, sliderId, valId;
        if (type === 'vibrate') {
            setFn = function(v) { window.RemoteApp.setVibration(v); };
            sliderId = 'vibSlider';
            valId = 'vibVal';
        } else if (type === 'suction') {
            setFn = function(v) { window.RemoteApp.setSuction(v); };
            sliderId = 'suctionSlider';
            valId = 'suctionVal';
        } else if (type === 'rotate') {
            setFn = function(v) { self._sendRotateRaw(v); };
            sliderId = null;
            valId = null;
        } else {
            return;
        }

        // 标准化 intervals 为数组
        var intervalArr;
        if (Array.isArray(intervals)) {
            intervalArr = intervals;
        } else if (typeof intervals === 'number') {
            intervalArr = [intervals];
        } else {
            intervalArr = [1000]; // 默认1秒
        }

        var patternIndex = 0;
        var currentLoop = 0;
        var maxLoops = (typeof loopCount === 'number' && loopCount > 0) ? loopCount : Infinity;

        function step() {
            // 一轮结束
            if (patternIndex >= pattern.length) {
                patternIndex = 0;
                currentLoop++;
                // 已达到循环上限
                if (maxLoops !== Infinity && currentLoop >= maxLoops) {
                    setFn(0);
                    self._updateSlider(sliderId, valId, 0);
                    console.log('[AIControl] ' + type + ' 模式执行完毕 (循环' + maxLoops + '次)');
                    return;
                }
            }

            var value = Math.max(0, Math.min(100, pattern[patternIndex]));
            var interval = intervalArr[patternIndex % intervalArr.length];

            setFn(value);
            self._updateSlider(sliderId, valId, value);

            patternIndex++;

            var timer = setTimeout(step, interval);
            self._patternTimers.push(timer);
        }

        step();
    },

    // ================================================================
    //  更新UI滑条(同步显示)
    // ================================================================
    _updateSlider: function(sliderId, valId, value) {
        if (!sliderId) return;
        var slider = document.getElementById(sliderId);
        var valEl = document.getElementById(valId);
        if (slider) slider.value = value;
        if (valEl) valEl.innerText = value + '%';
    },

    // ================================================================
    //  停止所有正在执行的指令
    // ================================================================
    stopAll: function() {
        // 清除所有变速模式定时器
        for (var i = 0; i < this._patternTimers.length; i++) {
            clearTimeout(this._patternTimers[i]);
        }
        this._patternTimers = [];

        // 清除顺序执行定时器
        if (this._sequenceTimer) {
            clearTimeout(this._sequenceTimer);
            this._sequenceTimer = null;
        }

        console.log('[AIControl] 已停止所有执行中的指令');
    },

    // ================================================================
    //  紧急停止(停止指令 + 归零设备)
    // ================================================================
    emergencyStop: function() {
        this.stopAll();
        if (window.RemoteApp) {
            window.RemoteApp.setVibration(0);
            window.RemoteApp.setSuction(0);
        }
        this._updateSlider('vibSlider', 'vibVal', 0);
        this._updateSlider('suctionSlider', 'suctionVal', 0);
        console.log('[AIControl] 紧急停止 — 设备已归零');
    }
};

// 自动初始化
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(function() {
        if (window.RemoteAIControl) {
            window.RemoteAIControl.init();
        }
    }, 600);
});
