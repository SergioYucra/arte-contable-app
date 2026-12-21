<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('regulations', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->nullable()->index();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->string('description', 500)->nullable();

            $table->string('pdf_vault_path', 255)->nullable();
            $table->unsignedBigInteger('pdf_size_bytes')->default(0);
            $table->unsignedSmallInteger('total_pages')->default(0);

            $table->string('summary_pdf_vault_path', 255)->nullable();
            $table->unsignedBigInteger('summary_pdf_size_bytes')->default(0);
            $table->unsignedSmallInteger('summary_total_pages')->default(0);

            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_published')->default(false);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_published', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('regulations');
    }
};
