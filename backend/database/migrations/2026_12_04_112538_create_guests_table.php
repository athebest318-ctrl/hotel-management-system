<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guests', function (Blueprint $table) {

            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->unique()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('first_name', 100);

            $table->string('last_name', 100);

            $table->string('email', 255)
                ->nullable();

            $table->string('phone', 30)
                ->nullable();

            $table->text('document_type')
                ->nullable();

            $table->text('document_number')
                ->nullable();

            $table->text('preferences')
                ->nullable();

            $table->text('notes')
                ->nullable();

            $table->timestamps();

            $table->softDeletes();

            $table->index(['last_name', 'first_name']);

            $table->index('email');

            $table->index('phone');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guests');
    }
};