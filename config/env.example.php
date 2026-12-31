<?php
/**
 * AirNova ISP — Environment Configuration
 * Copy this file to config/env.php (install_ubuntu.sh does this automatically!)
 */
return [
    'app_name' => 'AirNova ISP',
    'app_env'  => 'production',
    'timezone' => 'Asia/Karachi',

    // MariaDB / MySQL Database (Shared with FreeRADIUS 3.x)
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'airnova_radius',
        'user' => 'airnova_rad',
        'pass' => 'CHANGE_ME_STRONG_DB_PASS',
    ],

    // FreeRADIUS CoA / PoD Disconnect settings (Ubuntu freeradius-utils)
    'radius' => [
        'radclient_bin' => '/usr/bin/radclient',
        'default_coa_port' => 3799,
        'expired_pool' => 'expired_walled_garden',
    ],

    // Linked IPTV Server Integration (Webhook API OR Direct Shared MySQL DB)
    'iptv' => [
        'enabled' => true,
        'mode' => 'webhook', // 'webhook' | 'shared_db' | 'disabled'
        'api_url' => 'https://iptv.airnova.pk:8443/api/v2/radius-sync',
        'api_secret' => 'CHANGE_ME_IPTV_API_SECRET',
        'timeout_sec' => 8,

        // Optional: only used if mode === 'shared_db' (Direct SQL sync into your IPTV DB)
        'shared_db' => [
            'host' => '127.0.0.1',
            'port' => 3306,
            'name' => 'airnova_iptv',
            'user' => 'iptv_user',
            'pass' => 'CHANGE_ME_IPTV_DB_PASS',
            'users_table' => 'users',
        ],
    ],
];
