<?php

use App\Http\Controllers\Api\V1\AuthController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\GuestController;
use App\Http\Controllers\Api\V1\FloorController;
use App\Http\Controllers\Api\V1\RoomTypeController;
use App\Http\Controllers\Api\V1\RoomController;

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
/*
|--------------------------------------------------------------------------
| Stage 3 — Room Management
|--------------------------------------------------------------------------
*/

Route::prefix('v1')
    ->middleware(['auth:sanctum', 'active'])
    ->group(function () {

        // Просмотр
        Route::middleware('permission:rooms.view')
            ->group(function () {

                Route::get('/floors', [
                    FloorController::class, 'index'
                ]);

                Route::get('/floors/{floor}', [
                    FloorController::class, 'show'
                ]);

                Route::get('/room-types', [
                    RoomTypeController::class, 'index'
                ]);

                Route::get('/room-types/{roomType}', [
                    RoomTypeController::class, 'show'
                ]);

                Route::get('/rooms', [
                    RoomController::class, 'index'
                ]);

                Route::get('/rooms/{room}', [
                    RoomController::class, 'show'
                ]);
            });

        // Создание
        Route::middleware('permission:rooms.create')
            ->group(function () {

                Route::post('/floors', [
                    FloorController::class, 'store'
                ]);

                Route::post('/room-types', [
                    RoomTypeController::class, 'store'
                ]);

                Route::post('/rooms', [
                    RoomController::class, 'store'
                ]);
            });

        // Редактирование
        Route::middleware('permission:rooms.update')
            ->group(function () {

                Route::patch('/floors/{floor}', [
                    FloorController::class, 'update'
                ]);

                Route::patch('/room-types/{roomType}', [
                    RoomTypeController::class, 'update'
                ]);

                Route::patch('/rooms/{room}', [
                    RoomController::class, 'update'
                ]);
            });

        // Удаление
        Route::middleware('permission:rooms.delete')
            ->group(function () {

                Route::delete('/floors/{floor}', [
                    FloorController::class, 'destroy'
                ]);

                Route::delete('/room-types/{roomType}', [
                    RoomTypeController::class, 'destroy'
                ]);

                Route::delete('/rooms/{room}', [
                    RoomController::class, 'destroy'
                ]);
            });
    });

/*
|--------------------------------------------------------------------------
| Guest management
|--------------------------------------------------------------------------
*/

Route::prefix('v1')
    ->middleware(['auth:sanctum', 'active'])
    ->group(function () {

        Route::get('/guests', [GuestController::class, 'index'])
            ->middleware('permission:guests.view')
            ->name('guests.index');

        Route::get('/guests/{guest}', [GuestController::class, 'show'])
            ->withTrashed()
            ->middleware('permission:guests.view')
            ->name('guests.show');

        Route::post('/guests', [GuestController::class, 'store'])
            ->middleware('permission:guests.create')
            ->name('guests.store');

        Route::patch('/guests/{guest}', [GuestController::class, 'update'])
            ->middleware('permission:guests.update')
            ->name('guests.update');

        Route::delete('/guests/{guest}', [GuestController::class, 'destroy'])
            ->middleware('permission:guests.update')
            ->name('guests.destroy');

        Route::patch('/guests/{guest}/restore', [GuestController::class, 'restore'])
            ->withTrashed()
            ->middleware('permission:guests.update')
            ->name('guests.restore');
    });