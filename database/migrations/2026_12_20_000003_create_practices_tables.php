<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('practices', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->nullable()->index();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->string('description', 500)->nullable();

            $table->string('practice_vault_path', 255)->nullable();
            $table->string('practice_ext', 10)->nullable();
            $table->unsignedBigInteger('practice_size_bytes')->default(0);

            $table->string('resolution_vault_path', 255)->nullable();
            $table->string('resolution_ext', 10)->nullable();
            $table->unsignedBigInteger('resolution_size_bytes')->default(0);
            $table->boolean('resolution_requires_membership')->default(false);

            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_published')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_published', 'sort_order']);
        });

        Schema::create('practice_reviews', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('practice_id')->constrained('practices')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->text('admin_reply')->nullable();
            $table->foreignId('replied_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('replied_at')->nullable();
            $table->timestamp('edited_at')->nullable();
            $table->timestamp('hidden_at')->nullable();
            $table->foreignId('hidden_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['practice_id', 'user_id']);
            $table->index(['practice_id', 'hidden_at', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('practice_reviews');
        Schema::dropIfExists('practices');
    }
};
