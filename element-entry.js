// Bookmarks and cached City cards must re-enter through the protected page.
const oldPaths = new Set([
  "/element",
  "/element/",
  "/element/index.html",
  "/element/v5",
]);
module.exports = function elementEntry(pathname, res) {
  if (!oldPaths.has(pathname)) return false;
  res.set("Cache-Control", "no-store").redirect(302, "/element/v5/");
  return true;
};
