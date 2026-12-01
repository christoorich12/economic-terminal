import { registerTool } from '/terminal/workspace/tool-registry.js';

// Dealer exposure requires an explicit positioning methodology and a reliable
// chain/OI feed. Never present seeded numbers as GEX, gamma flips, or walls.
registerTool('opt-dealer-positioning', {
  label: 'Dealer Positioning',
  category: 'Options',
  duplicable: true,
  create(container) {
    const message = document.createElement('div');
    message.className = 'wsp-placeholder';
    message.textContent = 'Dealer positioning is unavailable. A validated exposure model and options feed must be connected before GEX, gamma flips, and walls can be displayed.';
    container.replaceChildren(message);
    return { destroy() { container.replaceChildren(); } };
  },
});
