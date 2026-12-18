{{--
    Presentación del simulador SIAT Académico dentro de la app.
    Con acceso: abre el simulador. Sin membresía: explica qué es y lleva a los planes.
    El simulador en sí son las pantallas de Max (resources/siat-academico) y se abre a pantalla completa.
--}}
@php
    // El recorrido de un mes dentro del simulador: es una secuencia real, por eso va numerada.
    $steps = [
        __('Emites las facturas de tus ventas'),
        __('Registras y confirmas tus compras'),
        __('Consolidas el mes'),
        __('Presentas los formularios 200 (IVA) y 400 (IT)'),
        __('Revisas tu extracto y haces el pago de práctica'),
    ];

    $contents = [
        [__('Cinco contribuyentes de práctica'), __('Tres sociedades, una empresa unipersonal y un profesional independiente. Cada uno con sus datos, su actividad y sus obligaciones.')],
        [__('Tres meses para practicar'), __('Octubre, noviembre y diciembre de 2026, con una guía de ocho pasos que se van marcando al cumplirlos.')],
        [__('Facturación'), __('Productos, clientes y facturas con su PDF. También puedes anular una factura y sacar reportes.')],
        [__('Declaraciones juradas'), __('Formularios 200, 400, 500 y 610, con vista previa antes de presentar y pago de práctica.')],
        [__('Buzón tributario'), __('Notificaciones y avisos como los que envía Impuestos Nacionales, para aprender a leerlos y responderlos.')],
        [__('Banco de ejercicios'), __('Los ejercicios que publica el docente y los que armes por tu cuenta.')],
    ];
@endphp

<x-app-layout title="SIAT Académico">
    <div class="py-6 sm:py-8">
        <div class="w-full px-4 sm:px-6 lg:px-8 space-y-6">

            <section
                aria-labelledby="siat-title"
                class="relative overflow-hidden rounded-2xl border border-[#174b58] p-6 sm:p-8 lg:p-9 text-[#f2f8f5] shadow-[0_13px_30px_rgba(18,59,77,0.12)]"
                style="background: radial-gradient(circle at 96% 2%, rgba(61, 153, 145, 0.26), transparent 36%), linear-gradient(118deg, #102f43 0%, #155767 68%, #176e6c 100%);"
            >
                <div class="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(270px,0.85fr)] items-center gap-8 lg:gap-12">
                    <div class="max-w-[590px]">
                        <span class="inline-flex items-center gap-2 font-mono text-[10px] font-medium tracking-[0.1em] uppercase text-[#a7d8c8]">
                            <span class="h-[7px] w-[7px] rounded-full bg-[#8be0b9] shadow-[0_0_0_4px_rgba(139,224,185,0.12)]" aria-hidden="true"></span>
                            {{ __('Simulador de práctica') }}
                        </span>

                        <h2 id="siat-title" class="mt-3.5 max-w-[510px] font-serif text-[27px] sm:text-[34px] font-medium leading-[1.08] tracking-[-0.015em] text-[#f5fbf8]">
                            {{ __('Practica los trámites de Impuestos Nacionales sin miedo a equivocarte') }}
                        </h2>

                        <p class="mt-2.5 max-w-[480px] text-[13px] leading-relaxed text-[#c6dedf]">
                            {{ __('Emite facturas, registra compras y ventas y presenta tus declaraciones con contribuyentes de práctica. Se ve como la Oficina Virtual, pero nada de lo que hagas aquí llega a Impuestos Nacionales.') }}
                        </p>

                        @if ($canEnter)
                            <div class="mt-5 flex flex-wrap items-center gap-3">
                                <a
                                    href="{{ route('siat.open') }}"
                                    class="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[7px] border border-[#a5e3c9] bg-[#a9e5cd] px-3.5 text-xs font-bold text-[#173f46] transition-all hover:-translate-y-0.5 hover:bg-[#c2f0dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83bd9f]"
                                >
                                    {{ __('Abrir el simulador') }}
                                </a>
                                <span class="text-xs text-[#c7dddc]">{{ __('Tu trabajo se guarda solo en tu cuenta.') }}</span>
                            </div>
                        @else
                            <p class="mt-4 max-w-[480px] text-[13px] font-semibold leading-relaxed text-[#edf5f1]">
                                {{ __('El simulador viene con la membresía.') }}
                            </p>
                            <div class="mt-3 flex flex-wrap items-center gap-3">
                                <a
                                    href="{{ route('membership.index') }}"
                                    class="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[7px] border border-[#a5e3c9] bg-[#a9e5cd] px-3.5 text-xs font-bold text-[#173f46] transition-all hover:-translate-y-0.5 hover:bg-[#c2f0dd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#83bd9f]"
                                >
                                    {{ __('Ver planes de membresía') }}
                                </a>
                            </div>
                        @endif
                    </div>

                    <div>
                        <h3 class="font-serif text-[17px] font-medium text-[#f4f9f7]">{{ __('El recorrido de un mes') }}</h3>
                        <ol class="mt-3 border-t border-white/15">
                            @foreach ($steps as $step)
                                <li class="flex items-baseline gap-3.5 border-b border-white/15 py-2.5">
                                    <span class="w-4 shrink-0 font-serif text-[17px] leading-none text-[#9fdac5]" aria-hidden="true">{{ $loop->iteration }}</span>
                                    <span class="text-[13px] leading-snug text-[#e3f0ee]">{{ $step }}</span>
                                </li>
                            @endforeach
                        </ol>
                    </div>
                </div>
            </section>

            @if ($isTeacher)
                <section class="rounded-brand border border-primary/30 bg-primary/5 p-5" aria-labelledby="siat-teacher-title">
                    <h3 id="siat-teacher-title" class="text-sm font-semibold text-foreground">{{ __('Entras como docente') }}</h3>
                    <p class="mt-1.5 max-w-[720px] text-sm leading-relaxed text-foreground">
                        {{ __('Además de practicar, puedes publicar ejercicios y casos del buzón para todos los estudiantes. Mientras los guardes como borrador, solo los ves tú.') }}
                    </p>
                    @if ($onlyStaff)
                        <p class="mt-2 max-w-[720px] text-sm leading-relaxed text-foreground">
                            {{ __('Por ahora el simulador solo lo ve el equipo administrativo: los estudiantes todavía no lo tienen en su menú.') }}
                        </p>
                    @endif
                </section>
            @endif

            <section class="rounded-brand border border-border bg-surface p-5 sm:p-6 shadow-xs" aria-labelledby="siat-contents-title">
                <h3 id="siat-contents-title" class="font-serif text-[20px] font-medium text-foreground">{{ __('Qué encuentras adentro') }}</h3>

                <dl class="mt-4 grid grid-cols-1 gap-x-10 md:grid-cols-2">
                    @foreach ($contents as [$name, $detail])
                        <div class="border-t border-border py-3.5">
                            <dt class="text-sm font-semibold text-foreground">{{ $name }}</dt>
                            <dd class="mt-1 max-w-[460px] text-sm leading-relaxed text-muted">{{ $detail }}</dd>
                        </div>
                    @endforeach
                </dl>

                <p class="border-t border-border pt-4 text-sm leading-relaxed text-muted">
                    {{ __('Es un simulador para aprender: las facturas, los formularios y los pagos que hagas aquí no tienen validez tributaria.') }}
                </p>
            </section>

        </div>
    </div>
</x-app-layout>
