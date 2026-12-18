/** Sends a copy of the product photo into the cart icon. */
export function flyToCart(photo: HTMLImageElement | null) {
  const target = document.querySelector("[data-cart-target]");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!photo || !target || reduceMotion) return;

  const from = photo.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, 220);
  const startX = from.left + (from.width - size) / 2;
  const startY = from.top + (from.height - size) / 2;
  const dx = to.left + to.width / 2 - (startX + size / 2);
  const dy = to.top + to.height / 2 - (startY + size / 2);

  const copy = document.createElement("img");
  copy.src = photo.currentSrc || photo.src;
  copy.alt = "";
  Object.assign(copy.style, {
    position: "fixed",
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "cover",
    borderRadius: "24px",
    zIndex: "2000",
    pointerEvents: "none",
  });
  document.body.append(copy);

  const flight = copy.animate(
    [
      { transform: "none" },
      {
        // Lifts off first, then drops into the bag
        transform: `translate(${dx * 0.45}px, ${Math.min(dy * 0.75, -40)}px) scale(.55) rotate(-10deg)`,
        offset: 0.5,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(14deg)`,
        opacity: 0.5,
      },
    ],
    { duration: 720, easing: "cubic-bezier(.45,.05,.35,1)" },
  );

  flight.onfinish = () => {
    copy.remove();
    target.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.35)" },
        { transform: "scale(1)" },
      ],
      { duration: 320, easing: "ease-out" },
    );
  };
}
