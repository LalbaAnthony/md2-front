<template>
  <article class="mx-auto flex max-w-prose flex-col gap-6 px-4 py-8">
    <h1 tabindex="-1" class="text-2xl font-bold">Privacy</h1>
    <section class="flex flex-col gap-2">
      <h2 class="text-lg font-semibold">What this website does not do</h2>
      <p>This website sets no cookie, runs no analytics and loads no third-party script.</p>
    </section>
    <section class="flex flex-col gap-2">
      <h2 class="text-lg font-semibold">What your browser stores</h2>
      <p>
        Your browser stores the current document, the settings and the appearance in its own local
        storage, on your device only. The Reset button, or clearing the data of this website in your
        browser, removes them.
      </p>
    </section>
    <section class="flex flex-col gap-2">
      <h2 class="text-lg font-semibold">What happens when you convert</h2>
      <p>
        Converting sends the document and the settings over HTTPS to md2-api.dev-it.app, which
        converts the document in memory and returns the file. The service never writes the document
        to disk and never logs its content.
      </p>
      <p>
        For each conversion, the service logs a request identifier, the theme, the format, the
        sizes, the durations, the number of warnings, and your IP address, which is used for rate
        limiting. These logs are kept for [RETENTION PERIOD].
      </p>
    </section>
    <section class="flex flex-col gap-2">
      <h2 class="text-lg font-semibold">What happens when you open a URL</h2>
      <p>
        Opening a URL makes your browser contact the host of that URL directly. That host sees your
        IP address.
      </p>
    </section>
    <section class="flex flex-col gap-2">
      <h2 class="text-lg font-semibold">Your rights</h2>
      <p>Controller: [CONTROLLER]</p>
      <p>Contact for data rights: [CONTACT EMAIL]</p>
    </section>
  </article>
</template>
