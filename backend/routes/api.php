<?php

use App\Http\Controllers\Api\V1\AuthController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\Api\V1\UserController;

Route::prefix('v1')->group(function () {

    /*
    |--------------------------------------------------------------------------
    | Health API
    |--------------------------------------------------------------------------
    */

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

    /*
    |--------------------------------------------------------------------------
    | Public Authentication
    |--------------------------------------------------------------------------
    */

    Route::middleware(['web', 'guest:web', 'throttle:5,1'])
        ->group(function () {

            Route::post('/register', [
                AuthController::class,
                'register',
            ]);

            Route::post('/login', [
                AuthController::class,
                'login',
            ]);
        });

    /*
    |--------------------------------------------------------------------------
    | Protected API
    |--------------------------------------------------------------------------
    */

    Route::middleware('auth:sanctum')
        ->group(function () {

            Route::post('/logout', [
                AuthController::class,
                'logout',
            ])->middleware('web');

            Route::middleware('active')
                ->group(function () {

                    Route::get('/me', [
                        AuthController::class,
                        'me',
                    ]);

                    Route::patch('/profile', [
                        AuthController::class,
                        'updateProfile',
                    ])->middleware('permission:profile.update');

                    Route::get('/admin/check', function () {

                        return response()->json([
                            'success' => true,
                            'message' => 'Доступ разрешён.',
                        ]);

                    })->middleware('permission:roles.manage');
                });
        });
});
Route::prefix('v1')
    ->middleware(['auth:sanctum', 'active'])
    ->group(function () {

        Route::get('/users', [
            UserController::class,
            'index',
        ])->middleware('permission:users.view');

        Route::get('/users/{user}', [
            UserController::class,
            'show',
        ])->middleware('permission:users.view');

        Route::get('/roles', [
            UserController::class,
            'roles',
        ])->middleware('permission:roles.manage');

        Route::post('/users', [
            UserController::class,
            'store',
        ])->middleware([
            'permission:users.create',
            'permission:roles.manage',
        ]);

        Route::patch('/users/{user}', [
            UserController::class,
            'update',
        ])->middleware('permission:roles.manage');

        Route::put('/users/{user}/roles', [
            UserController::class,
            'updateRoles',
        ])->middleware('permission:roles.manage');

        Route::patch('/users/{user}/status', [
            UserController::class,
            'updateStatus',
        ])->middleware('permission:users.delete');

    });