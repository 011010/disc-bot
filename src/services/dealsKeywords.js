const CATEGORY_KEYWORDS = {
  gpu: ['gpu', 'graphics card', 'rtx', 'radeon', 'geforce', 'video card', 'tarjeta grafica', 'tarjeta gráfica'],
  ssd: ['ssd', 'nvme', 'solid state', 'm.2', 'disco solido', 'disco sólido', 'unidad de estado solido'],
  monitor: ['monitor', 'display', 'oled', 'pantalla'],
  consolas: ['ps5', 'playstation', 'xbox', 'nintendo switch', 'console', 'consola'],
};

function filterByKeywords(posts, keywords) {
  const lowerKeywords = (keywords ?? []).map((keyword) => keyword.toLowerCase());
  return posts.filter((post) => {
    if (!post.title) return false;
    const title = post.title.toLowerCase();
    return lowerKeywords.some((keyword) => title.includes(keyword));
  });
}

module.exports = {
  CATEGORY_KEYWORDS,
  filterByKeywords,
};
