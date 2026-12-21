<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Currency
    |--------------------------------------------------------------------------
    |
    | Single-currency v1. Money is stored as DECIMAL(15,2) and handled with an
    | integer-santim value object; never float.
    |
    */

    'currency' => env('APP_CURRENCY', 'ETB'),

    'money' => [
        'decimal_places' => 2,
        'scale' => 100,
    ],

    /*
    |--------------------------------------------------------------------------
    | Timezones
    |--------------------------------------------------------------------------
    |
    | Instants are stored in UTC. Business dates are stored as DATE values and
    | displayed in the organization's timezone.
    |
    */

    'storage_timezone' => 'UTC',

    'display_timezone' => env('APP_DISPLAY_TIMEZONE', 'Africa/Addis_Ababa'),

    /*
    |--------------------------------------------------------------------------
    | Security policy
    |--------------------------------------------------------------------------
    */

    'security' => [
        'password_confirmation_timeout' => env('EQUB_PASSWORD_CONFIRM_TIMEOUT', 10800),
    ],

];
