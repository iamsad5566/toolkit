<script>
  let { milestone = null, onClose = () => {} } = $props();

  function onKey(e) {
    if (e.key === 'Escape' && milestone) onClose();
  }
</script>

<svelte:window onkeydown={onKey} />

{#if milestone}
  <div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <!-- Scrim -->
    <button
      type="button"
      class="absolute inset-0 bg-slate-900/90 backdrop-blur-sm cursor-pointer border-none p-0"
      onclick={onClose}
      aria-label="Close modal"
    ></button>

    <!-- Dialog Box -->
    <div
      class="relative bg-[#fdfbf7] text-slate-800 rounded-sm w-full max-w-2xl shadow-2xl border-4 border-slate-800 max-h-[90vh] overflow-hidden flex flex-col z-10"
      style="box-shadow: 12px 12px 0px rgba(30, 41, 59, 1);"
      role="dialog"
      aria-modal="true"
    >
      <!-- Header Image (For Schools) -->
      {#if milestone.image}
        <div class="w-full h-48 sm:h-64 overflow-hidden border-b-4 border-slate-800 shrink-0 relative">
          <img
            src={milestone.image}
            alt={milestone.title}
            class="w-full h-full object-cover"
          />
        </div>
      {/if}

      <!-- Main Content Area -->
      <div class="p-6 sm:p-8 overflow-y-auto flex-1 min-h-0">
        <div class="flex items-center gap-4 mb-4">
          {#if milestone.icon}
            <img
              src={milestone.icon}
              class="w-12 h-12 object-contain"
              alt="logo"
            />
          {/if}
          <div>
            <div class="text-slate-500 font-mono font-bold text-sm border-b-2 border-slate-200 inline-block">
              {milestone.year}
            </div>
            <h2 class="text-3xl font-bold font-serif text-slate-800 m-0">
              {milestone.title}
            </h2>
          </div>
        </div>

        {#if milestone.description}
          <p class="text-xl text-slate-600 italic mb-6 font-sans">
            {milestone.description}
          </p>
        {/if}

        <!-- Narrative Section (Details) -->
        {#if milestone.details}
          <p class="text-lg leading-relaxed font-serif text-slate-700 mb-8 whitespace-pre-line">
            {milestone.details}
          </p>
        {/if}

        <!-- Projects Section -->
        {#if milestone.projects && milestone.projects.length > 0}
          <div class="space-y-4 mt-6">
            <h3 class="font-mono font-bold text-slate-400 uppercase tracking-widest text-sm mb-3">
              Key Projects
            </h3>
            <div class="grid gap-4">
              {#each milestone.projects as project, i}
                <div class="p-4 border-2 border-slate-200 hover:border-slate-800 transition-colors bg-white/50 group rounded-none">
                  <h4 class="font-bold text-lg mb-1 group-hover:text-blue-600 transition-colors font-sans text-slate-800">
                    # {project.name}
                  </h4>
                  <p class="text-slate-600 font-serif leading-snug m-0">
                    {project.description}
                  </p>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>

      <!-- Footer -->
      <div class="p-4 bg-slate-50 border-t-2 border-slate-100 flex justify-end shrink-0">
        <button
          onclick={onClose}
          class="px-8 py-2 bg-slate-800 text-white hover:bg-black font-bold rounded-sm transition-transform active:scale-95 border-none cursor-pointer text-sm"
        >
          Close
        </button>
      </div>
    </div>
  </div>
{/if}
