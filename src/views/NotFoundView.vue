<template>
  <article class="mx-auto flex max-w-prose flex-col gap-4 px-4 py-8">
    <h1 tabindex="-1" class="text-2xl font-bold">Page not found</h1>
    <p>No page exists at this address.</p>
    <p>
      <RouterLink
        to="/"
        class="inline-flex min-h-11 items-center text-accent underline underline-offset-2 hover:text-accent-hover lg:min-h-0"
      >
        Go to the converter
      </RouterLink>
    </p>
  </article>
</template>
