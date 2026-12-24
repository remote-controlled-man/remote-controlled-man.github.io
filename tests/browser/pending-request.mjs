// Keep the first response pending while the user makes a second choice.
export async function withPendingRequest(page, path, interact) {
  const release = Promise.withResolvers();
  const requested = Promise.withResolvers();
  const pattern = '**' + path;
  await page.route(
    pattern,
    async (route) => {
      requested.resolve();
      await release.promise;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await interact(requested.promise);
  } finally {
    release.resolve();
  }
}
