<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dreams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedInteger('entry_number')->unique();
            $table->string('commitment', 200);
            $table->string('dream', 200);
            $table->unsignedInteger('supports_count')->default(0);
            $table->boolean('is_visible')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('dream_supports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dream_id')->constrained('dreams')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['dream_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dream_supports');
        Schema::dropIfExists('dreams');
    }
};
