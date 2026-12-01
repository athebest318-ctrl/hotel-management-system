<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;

Route::prefix('v1')->group(function () {

    Route::get('/health', function () {

        try {
            DB::connection()->getPdo();

            return response()->json([
                'success' => true,
                'application' => 'Hotel Management System',
                'version' => '1.0.0',
                'backend' => 'Laravel',
                'database' => 'connected',
                'status' => 'healthy',
            ]);

        } catch (\Throwable $e) {

            report($e);

            return response()->json([
                'success' => false,
                'application' => 'Hotel Management System',
                'database' => 'disconnected',
                'status' => 'unhealthy',
            ], 503);
        }
    });

});