<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();

            $table->foreignId('floor_id')
                ->constrained()
                ->restrictOnDelete();

            $table->foreignId('room_type_id')
                ->constrained()
                ->restrictOnDelete();

            $table->string('number', 10)->unique();

            $table->string('status', 30)
                ->default('available');

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['floor_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};