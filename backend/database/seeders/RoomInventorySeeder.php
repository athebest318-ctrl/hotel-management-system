<?php

namespace Database\Seeders;

use App\Models\Floor;
use App\Models\RoomType;
use App\Models\Room;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoomInventorySeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {

            $floors = [];

            for ($i = 1; $i <= 3; $i++) {
                $floors[$i] = Floor::firstOrCreate(
                    ['number' => $i],
                    ['name' => "Этаж {$i}"]
                );
            }

            $types = [
                'standard' => [
                    'name' => 'Стандарт',
                    'capacity' => 1,
                    'price_per_night' => '15000.00',
                    'description' => 'Одноместный номер',
                ],

                'double' => [
                    'name' => 'Двухместный',
                    'capacity' => 2,
                    'price_per_night' => '22000.00',
                    'description' => 'Номер для двух гостей',
                ],

                'comfort' => [
                    'name' => 'Комфорт',
                    'capacity' => 2,
                    'price_per_night' => '30000.00',
                    'description' => 'Номер повышенной комфортности',
                ],

                'luxury' => [
                    'name' => 'Люкс',
                    'capacity' => 3,
                    'price_per_night' => '45000.00',
                    'description' => 'Номер премиальной категории',
                ],

                'family' => [
                    'name' => 'Семейный',
                    'capacity' => 4,
                    'price_per_night' => '50000.00',
                    'description' => 'Номер для семейного проживания',
                ],
            ];

            $roomTypes = [];

            foreach ($types as $key => $type) {
                $roomTypes[$key] = RoomType::firstOrCreate(
                    ['name' => $type['name']],
                    $type
                );
            }

            $rooms = [
                ['101', 1, 'standard', 'available'],
                ['102', 1, 'standard', 'occupied'],
                ['103', 1, 'double', 'cleaning'],
                ['104', 1, 'double', 'available'],
                ['105', 1, 'comfort', 'available'],

                ['201', 2, 'standard', 'occupied'],
                ['202', 2, 'double', 'available'],
                ['203', 2, 'comfort', 'cleaning'],
                ['204', 2, 'comfort', 'available'],
                ['205', 2, 'family', 'available'],

                ['301', 3, 'luxury', 'available'],
                ['302', 3, 'luxury', 'maintenance'],
                ['303', 3, 'family', 'available'],
                ['304', 3, 'comfort', 'out_of_service'],
                ['305', 3, 'family', 'available'],
            ];

            foreach ($rooms as $room) {

                [$number, $floor, $type, $status] = $room;

                Room::firstOrCreate(
                    ['number' => $number],
                    [
                        'floor_id' => $floors[$floor]->id,
                        'room_type_id' => $roomTypes[$type]->id,
                        'status' => $status,
                        'notes' => null,
                    ]
                );
            }
        });
    }
}