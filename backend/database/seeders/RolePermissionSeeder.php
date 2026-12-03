<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Permission;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {

            $permissions = [
                'dashboard.view' => 'Просмотр панели управления',

                'users.view' => 'Просмотр пользователей',
                'users.create' => 'Создание пользователей',
                'users.update' => 'Редактирование пользователей',
                'users.delete' => 'Деактивация пользователей',
                'roles.manage' => 'Управление ролями',

                'rooms.view' => 'Просмотр номеров',
                'rooms.create' => 'Создание номеров',
                'rooms.update' => 'Редактирование номеров',
                'rooms.delete' => 'Удаление номеров',

                'guests.view' => 'Просмотр гостей',
                'guests.create' => 'Создание гостей',
                'guests.update' => 'Редактирование гостей',

                'bookings.view' => 'Просмотр бронирований',
                'bookings.create' => 'Создание бронирований',
                'bookings.update' => 'Редактирование бронирований',
                'bookings.cancel' => 'Отмена бронирований',

                'bookings.own' => 'Собственные бронирования',

                'stays.check_in' => 'Заселение гостей',
                'stays.check_out' => 'Выселение гостей',

                'payments.view' => 'Просмотр платежей',
                'payments.create' => 'Приём платежей',
                'payments.refund' => 'Возврат платежей',

                'services.view' => 'Просмотр услуг',
                'services.manage' => 'Управление услугами',

                'housekeeping.view' => 'Просмотр задач уборки',
                'housekeeping.manage' => 'Управление уборкой',
                'housekeeping.own' => 'Собственные задачи уборки',

                'reports.view' => 'Просмотр отчётов',
                'reports.financial' => 'Финансовые отчёты',

                'profile.view' => 'Просмотр своего профиля',
                'profile.update' => 'Редактирование своего профиля',
            ];

            foreach ($permissions as $slug => $name) {
                Permission::updateOrCreate(
                    ['slug' => $slug],
                    ['name' => $name]
                );
            }

            $profile = [
                'profile.view',
                'profile.update',
            ];

            $roles = [
                'super_admin' => [
                    'name' => 'Супер-администратор',
                    'permissions' => array_keys($permissions),
                ],

                'admin' => [
                    'name' => 'Администратор',
                    'permissions' => array_values(array_diff(
                        array_keys($permissions),
                        [
                            'roles.manage',
                            'users.create',
                            'users.update',
                            'users.delete',
                        ]
                    )),
                ],

                'manager' => [
                    'name' => 'Менеджер',
                    'permissions' => array_merge($profile, [
                        'dashboard.view',
                        'rooms.view',
                        'guests.view',
                        'bookings.view',
                        'bookings.create',
                        'bookings.update',
                        'bookings.cancel',
                        'stays.check_in',
                        'stays.check_out',
                        'housekeeping.view',
                        'housekeeping.manage',
                        'reports.view',
                    ]),
                ],

                'receptionist' => [
                    'name' => 'Ресепшен',
                    'permissions' => array_merge($profile, [
                        'dashboard.view',
                        'rooms.view',
                        'guests.view',
                        'guests.create',
                        'guests.update',
                        'bookings.view',
                        'bookings.create',
                        'bookings.update',
                        'bookings.cancel',
                        'stays.check_in',
                        'stays.check_out',
                        'payments.view',
                        'payments.create',
                        'services.view',
                    ]),
                ],

                'housekeeping' => [
                    'name' => 'Сотрудник уборки',
                    'permissions' => array_merge($profile, [
                        'housekeeping.own',
                    ]),
                ],

                'accountant' => [
                    'name' => 'Бухгалтер',
                    'permissions' => array_merge($profile, [
                        'dashboard.view',
                        'payments.view',
                        'payments.create',
                        'payments.refund',
                        'reports.financial',
                        'services.view',
                    ]),
                ],

                'guest' => [
                    'name' => 'Гость',
                    'permissions' => array_merge($profile, [
                        'bookings.own',
                    ]),
                ],
            ];

            foreach ($roles as $slug => $data) {

                $role = Role::updateOrCreate(
                    ['slug' => $slug],
                    ['name' => $data['name']]
                );

                $permissionIds = Permission::whereIn(
                    'slug',
                    $data['permissions']
                )->pluck('id')->all();

                $role->permissions()->sync($permissionIds);
            }
        });
    }
}