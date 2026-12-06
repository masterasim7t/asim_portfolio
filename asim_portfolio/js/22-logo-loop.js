/* ===== Logo loop (tools row under the Skills cards) =====
   Self-contained: injects its own CSS and mounts itself right after the .skill-flips grid.
   Vanilla port of the React Bits "LogoLoop" (line layout): endless scroll, soft edge fade,
   pauses on hover, drag / fling, hover scale + brand colour, respects reduced-motion.
   Logos are inline SVG (Simple Icons) -> razor sharp at any size, no external requests. */
(function () {
  'use strict';

  var LOGOS = [ { "n": "Meta Ads", "c": "#0467DF", "p": "M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z" }, { "n": "Google Ads", "c": "#4285F4", "p": "M3.9998 22.9291C1.7908 22.9291 0 21.1383 0 18.9293s1.7908-3.9998 3.9998-3.9998 3.9998 1.7908 3.9998 3.9998-1.7908 3.9998-3.9998 3.9998zm19.4643-6.0004L15.4632 3.072C14.3586 1.1587 11.9121.5028 9.9988 1.6074S7.4295 5.1585 8.5341 7.0718l8.0009 13.8567c1.1046 1.9133 3.5511 2.5679 5.4644 1.4646 1.9134-1.1046 2.568-3.5511 1.4647-5.4644zM7.5137 4.8438L1.5645 15.1484A4.5 4.5 0 0 1 4 14.4297c2.5597-.0075 4.6248 2.1585 4.4941 4.7148l3.2168-5.5723-3.6094-6.25c-.4499-.7793-.6322-1.6394-.5878-2.4784z" }, { "n": "HubSpot", "c": "#FF7A59", "p": "M18.164 7.93V5.084a2.198 2.198 0 001.267-1.978v-.067A2.2 2.2 0 0017.238.845h-.067a2.2 2.2 0 00-2.193 2.193v.067a2.196 2.196 0 001.252 1.973l.013.006v2.852a6.22 6.22 0 00-2.969 1.31l.012-.01-7.828-6.095A2.497 2.497 0 104.3 4.656l-.012.006 7.697 5.991a6.176 6.176 0 00-1.038 3.446c0 1.343.425 2.588 1.147 3.607l-.013-.02-2.342 2.343a1.968 1.968 0 00-.58-.095h-.002a2.033 2.033 0 102.033 2.033 1.978 1.978 0 00-.1-.595l.005.014 2.317-2.317a6.247 6.247 0 104.782-11.134l-.036-.005zm-.964 9.378a3.206 3.206 0 113.215-3.207v.002a3.206 3.206 0 01-3.207 3.207z" }, { "n": "n8n", "c": "#FF91AC", "p": "M4.8 16.8c.45 0 .6-.15.6-.6V15c0-1.8.6-2.4 2.4-2.4H9c1.8 0 2.4.6 2.4 2.4v1.2c0 .45.15.6.6.6s.6-.15.6-.6V15c0-1.8.6-2.4 2.4-2.4h1.2c1.8 0 2.4.6 2.4 2.4v1.2c0 .45.15.6.6.6s.6-.15.6-.6V15c0-1.8.6-2.4 2.4-2.4h1.2c.45 0 .6-.15.6-.6s-.15-.6-.6-.6h-1.2c-1.8 0-2.4-.6-2.4-2.4V7.8c0-.45-.15-.6-.6-.6s-.6.15-.6.6V9c0 1.8-.6 2.4-2.4 2.4H15c-1.8 0-2.4-.6-2.4-2.4V7.8c0-.45-.15-.6-.6-.6s-.6.15-.6.6V9c0 1.8-.6 2.4-2.4 2.4H7.8c-1.8 0-2.4-.6-2.4-2.4V7.8c0-.45-.15-.6-.6-.6s-.6.15-.6.6V9c0 1.8-.6 2.4-2.4 2.4H.6c-.45 0-.6.15-.6.6s.15.6.6.6h1.2c1.8 0 2.4.6 2.4 2.4v1.2c0 .45.15.6.6.6" }, { "n": "Zapier", "c": "#FF4F00", "p": "M4.157 0A4.151 4.151 0 0 0 0 4.161v15.678A4.151 4.151 0 0 0 4.157 24h15.682A4.152 4.152 0 0 0 24 19.839V4.161A4.152 4.152 0 0 0 19.839 0H4.157Zm10.61 8.761h.03a.577.577 0 0 1 .23.038.585.585 0 0 1 .201.124.63.63 0 0 1 .162.431.612.612 0 0 1-.162.435.58.58 0 0 1-.201.128.58.58 0 0 1-.23.042.529.529 0 0 1-.235-.042.585.585 0 0 1-.332-.328.559.559 0 0 1-.038-.235.613.613 0 0 1 .17-.431.59.59 0 0 1 .405-.162Zm2.853 1.572c.03.004.061.004.095.004.325-.011.646.064.937.219.238.144.431.355.552.609.128.279.189.582.185.888v.193a2 2 0 0 1 0 .219h-2.498c.003.227.075.45.204.642a.78.78 0 0 0 .646.265.714.714 0 0 0 .484-.136.642.642 0 0 0 .23-.318l.915.257a1.398 1.398 0 0 1-.28.537c-.14.159-.321.284-.521.355a2.234 2.234 0 0 1-.836.136 1.923 1.923 0 0 1-1.001-.245 1.618 1.618 0 0 1-.665-.703 2.221 2.221 0 0 1-.227-1.036 1.95 1.95 0 0 1 .48-1.398 1.9 1.9 0 0 1 1.3-.488Zm-9.607.023c.162.004.325.026.48.079.207.065.4.174.563.314.26.302.393.692.366 1.088v2.276H8.53l-.109-.711h-.065c-.064.163-.155.31-.272.439a1.122 1.122 0 0 1-.374.264 1.023 1.023 0 0 1-.453.083 1.334 1.334 0 0 1-.866-.264.965.965 0 0 1-.329-.801.993.993 0 0 1 .076-.431 1.02 1.02 0 0 1 .242-.363 1.478 1.478 0 0 1 1.043-.303h.952v-.181a.696.696 0 0 0-.136-.454.553.553 0 0 0-.438-.154.695.695 0 0 0-.378.086.48.48 0 0 0-.193.254l-.99-.144a1.26 1.26 0 0 1 .257-.563c.14-.174.321-.302.533-.378.261-.091.54-.136.82-.129.053-.003.106-.007.163-.007Zm4.384.007c.174 0 .347.038.506.114.182.083.34.211.458.374.257.423.377.911.351 1.406a2.53 2.53 0 0 1-.355 1.448 1.148 1.148 0 0 1-1.009.517c-.204 0-.401-.045-.582-.136a1.052 1.052 0 0 1-.48-.457 1.298 1.298 0 0 1-.114-.234h-.045l.004 1.784h-1.059v-4.713h.904l.117.805h.057c.068-.208.177-.401.328-.56a1.129 1.129 0 0 1 .843-.344h.076v-.004Zm7.559.084h.903l.113.805h.053a1.37 1.37 0 0 1 .235-.484.813.813 0 0 1 .313-.242.82.82 0 0 1 .39-.076h.234v1.051h-.401a.662.662 0 0 0-.313.008.623.623 0 0 0-.272.155.663.663 0 0 0-.174.26.683.683 0 0 0-.027.314v1.875h-1.054v-3.666Zm-17.515.003h3.262v.896L3.73 13.104l.034.113h1.973l.042.9H2.4v-.9l1.931-1.754-.045-.117H2.441v-.896Zm11.815 0h1.055v3.659h-1.055V10.45Zm3.443.684.019.016a.69.69 0 0 0-.351.045.756.756 0 0 0-.287.204c-.11.155-.174.336-.189.522h1.545c-.034-.526-.257-.787-.74-.787h.003Zm-5.718.163c-.026 0-.057 0-.083.004a.78.78 0 0 0-.31.053.746.746 0 0 0-.257.189 1.016 1.016 0 0 0-.204.695v.064c-.015.257.057.507.204.711a.634.634 0 0 0 .253.196.638.638 0 0 0 .314.061.644.644 0 0 0 .578-.265c.14-.223.204-.48.189-.74a1.216 1.216 0 0 0-.181-.711.677.677 0 0 0-.503-.257Zm-4.509 1.266a.464.464 0 0 0-.268.102.373.373 0 0 0-.114.276c0 .053.008.106.027.155a.375.375 0 0 0 .087.132.576.576 0 0 0 .397.11v.004a.863.863 0 0 0 .563-.182.573.573 0 0 0 .211-.457v-.14h-.903Z" }, { "n": "Make", "c": "#6D00CC", "p": "M13.38 3.498c-.27 0-.511.19-.566.465L9.85 18.986a.578.578 0 0 0 .453.678l4.095.826a.58.58 0 0 0 .682-.455l2.963-15.021a.578.578 0 0 0-.453-.678l-4.096-.826a.589.589 0 0 0-.113-.012zm-5.876.098a.576.576 0 0 0-.516.318L.062 17.697a.575.575 0 0 0 .256.774l3.733 1.877a.578.578 0 0 0 .775-.258l6.926-13.781a.577.577 0 0 0-.256-.776L7.762 3.658a.571.571 0 0 0-.258-.062zm11.74.115a.576.576 0 0 0-.576.576v15.426c0 .318.258.578.576.578h4.178a.58.58 0 0 0 .578-.578V4.287a.578.578 0 0 0-.578-.576Z" }, { "n": "Google Sheets", "c": "#34A853", "p": "M11.318 12.545H7.91v-1.909h3.41v1.91zM14.728 0v6h6l-6-6zm1.363 10.636h-3.41v1.91h3.41v-1.91zm0 3.273h-3.41v1.91h3.41v-1.91zM20.727 6.5v15.864c0 .904-.732 1.636-1.636 1.636H4.909a1.636 1.636 0 0 1-1.636-1.636V1.636C3.273.732 4.005 0 4.909 0h9.318v6.5h6.5zm-3.273 2.773H6.545v7.909h10.91v-7.91zm-6.136 4.636H7.91v1.91h3.41v-1.91z" }, { "n": "Google Apps Script", "c": "#4285F4", "p": "M12.363 2.54a3.136 3.136 0 0 0-.376.022 2.864 2.864 0 0 0-1.589.828c-.562.58-.82 1.115-.773 1.943-.01.264.193 1.023.272 1.274 1.115 3.546 2.09 6.75 3.26 10.279.08.246.168.486.267.72.02.047.035.046.048-.004.077-.297.174-.612.29-.945.894-2.576 1.772-5.14 2.633-7.696a.345.345 0 0 0 .004-.217 163.054 163.054 0 0 0-1.49-4.572 2.603 2.603 0 0 0-.704-.933c-.55-.46-1.166-.694-1.842-.7Zm9.078.117a2.734 2.734 0 0 0-2.878 1.828l-4.576 13.289a2.734 2.734 0 0 0 1.695 3.475l.12.04a2.734 2.734 0 0 0 3.475-1.694L23.85 6.307a2.734 2.734 0 0 0-1.695-3.476c-.233-.1-.506-.124-.716-.174ZM12.375 3.96a1.396 1.396 0 1 1 0 2.791 1.395 1.395 0 0 1 0-2.79zm8.809.07a1.402 1.402 0 1 1 0 2.803 1.402 1.402 0 0 1 0-2.803zM5.419 7.605a2.853 2.853 0 0 0-.468.052 2.683 2.683 0 0 0-1.337.627 2.62 2.62 0 0 0-.924 1.833 3.808 3.808 0 0 0 0 .648 2.52 2.52 0 0 0 .673 1.52c.221.238.465.454.732.648 3.043 2.21 6.08 4.43 9.108 6.664a.78.78 0 0 0 .158.089c.03-.043.032-.098.007-.167a17.409 17.409 0 0 0-.317-1.066 532.752 532.752 0 0 1-2.02-6.251 41.91 41.91 0 0 0-.497-1.477c-.967-.849-2.078-1.6-3.023-2.302A3.848 3.848 0 0 0 6.153 7.7a2.388 2.388 0 0 0-.734-.094Zm.02 1.424a1.398 1.398 0 1 1 0 2.796 1.398 1.398 0 0 1 0-2.796zm-2.458 6.792c-.733-.006-1.375.202-1.927.622a2.72 2.72 0 0 0-.95 1.45 2.78 2.78 0 0 0-.09 1.04 2.74 2.74 0 0 0 .695 1.583c.664.578 1.26.85 2 .945 1.42-.005 2.84-.012 4.262-.02h.418c2.277-.003 4.513-.002 6.706.003.148.005.28.003.392-.01.06-.005.091-.031.092-.077a10.656 10.656 0 0 0-.834-.653 488.746 488.746 0 0 1-6.57-4.815.236.236 0 0 0-.14-.047c-1.34-.003-2.691-.01-4.054-.02zm-.19 1.418a1.402 1.402 0 1 1 0 2.803 1.402 1.402 0 0 1 0-2.803zm13.874.002a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z" }, { "n": "Power BI", "c": "#F2C811", "p": "M10 12a1 1 0 0 1 1 1v11H4a1 1 0 0 1-1-1V13a1 1 0 0 1 1-1h6Zm-2-.5V7a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v17h-4.5V13a1.5 1.5 0 0 0-1.5-1.5H8Zm5-6V1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v22a1 1 0 0 1-1 1h-3.5V7A1.5 1.5 0 0 0 15 5.5h-2Z" }, { "n": "Google Analytics", "c": "#E37400", "p": "M22.84 2.9982v17.9987c.0086 1.6473-1.3197 2.9897-2.967 2.9984a2.9808 2.9808 0 01-.3677-.0208c-1.528-.226-2.6477-1.5558-2.6105-3.1V3.1204c-.0369-1.5458 1.0856-2.8762 2.6157-3.1 1.6361-.1915 3.1178.9796 3.3093 2.6158.014.1201.0208.241.0202.3619zM4.1326 18.0548c-1.6417 0-2.9726 1.331-2.9726 2.9726C1.16 22.6691 2.4909 24 4.1326 24s2.9726-1.3309 2.9726-2.9726-1.331-2.9726-2.9726-2.9726zm7.8728-9.0098c-.0171 0-.0342 0-.0513.0003-1.6495.0904-2.9293 1.474-2.891 3.1256v7.9846c0 2.167.9535 3.4825 2.3505 3.763 1.6118.3266 3.1832-.7152 3.5098-2.327.04-.1974.06-.3983.0593-.5998v-8.9585c.003-1.6474-1.33-2.9852-2.9773-2.9882z" } ];

  var SPEED = 80;          // px per second (negative = reverse)
  var LOGO_HEIGHT = 44;    // px
  var GAP = 64;            // px
  var FADE = 0.12;         // fade width as a fraction of the row
  var HOVER_SPEED = 0;     // speed while hovered (0 = pause)

  var CSS = '' +
    '.logoloop-wrap{margin-top:clamp(28px,5vw,56px);width:100%}' +
    '.logoloop{--ll-gap:' + GAP + 'px;--ll-h:' + LOGO_HEIGHT + 'px;position:relative;overflow:hidden;overflow:clip;' +
    'padding:6px 0 30px;cursor:grab;touch-action:pan-y pinch-zoom;-webkit-tap-highlight-color:transparent;' +
    '-webkit-mask-image:linear-gradient(to right,rgba(0,0,0,0.000) 0.00%,rgba(0,0,0,0.005) 1.00%,rgba(0,0,0,0.035) 2.00%,rgba(0,0,0,0.104) 3.00%,rgba(0,0,0,0.210) 4.00%,rgba(0,0,0,0.347) 5.00%,rgba(0,0,0,0.500) 6.00%,rgba(0,0,0,0.653) 7.00%,rgba(0,0,0,0.790) 8.00%,rgba(0,0,0,0.896) 9.00%,rgba(0,0,0,0.965) 10.00%,rgba(0,0,0,0.995) 11.00%,rgba(0,0,0,1.000) 12.00%,rgba(0,0,0,1.000) 88.00%,rgba(0,0,0,0.995) 89.00%,rgba(0,0,0,0.965) 90.00%,rgba(0,0,0,0.896) 91.00%,rgba(0,0,0,0.790) 92.00%,rgba(0,0,0,0.653) 93.00%,rgba(0,0,0,0.500) 94.00%,rgba(0,0,0,0.347) 95.00%,rgba(0,0,0,0.210) 96.00%,rgba(0,0,0,0.104) 97.00%,rgba(0,0,0,0.035) 98.00%,rgba(0,0,0,0.005) 99.00%,rgba(0,0,0,0.000) 100.00%);mask-image:linear-gradient(to right,rgba(0,0,0,0.000) 0.00%,rgba(0,0,0,0.005) 1.00%,rgba(0,0,0,0.035) 2.00%,rgba(0,0,0,0.104) 3.00%,rgba(0,0,0,0.210) 4.00%,rgba(0,0,0,0.347) 5.00%,rgba(0,0,0,0.500) 6.00%,rgba(0,0,0,0.653) 7.00%,rgba(0,0,0,0.790) 8.00%,rgba(0,0,0,0.896) 9.00%,rgba(0,0,0,0.965) 10.00%,rgba(0,0,0,0.995) 11.00%,rgba(0,0,0,1.000) 12.00%,rgba(0,0,0,1.000) 88.00%,rgba(0,0,0,0.995) 89.00%,rgba(0,0,0,0.965) 90.00%,rgba(0,0,0,0.896) 91.00%,rgba(0,0,0,0.790) 92.00%,rgba(0,0,0,0.653) 93.00%,rgba(0,0,0,0.500) 94.00%,rgba(0,0,0,0.347) 95.00%,rgba(0,0,0,0.210) 96.00%,rgba(0,0,0,0.104) 97.00%,rgba(0,0,0,0.035) 98.00%,rgba(0,0,0,0.005) 99.00%,rgba(0,0,0,0.000) 100.00%)}' +
    '.logoloop[data-dragging],.logoloop[data-dragging] *{cursor:grabbing}' +
    '.logoloop__track{display:flex;width:max-content;will-change:transform;user-select:none;-webkit-user-select:none}' +
    '.logoloop__list{display:flex;align-items:center;margin:0;padding:0;list-style:none}' +
    '.logoloop__item{position:relative;flex:0 0 auto;margin-right:var(--ll-gap);height:var(--ll-h);' +
    'color:var(--ink);transition:color .35s ease,opacity .6s ease}' +
    '.logoloop[data-intro] .logoloop__item{opacity:0}' +
    '.logoloop__item svg{display:block;height:100%;width:auto;aspect-ratio:1/1;fill:currentColor;' +
    'transition:transform .3s cubic-bezier(.4,0,.2,1);pointer-events:none}' +
    '.logoloop__item:hover{color:var(--ll-c)}' +
    '.logoloop__item:hover svg{transform:scale(1.2)}' +
    '.logoloop__tip{position:absolute;top:100%;left:50%;margin-top:10px;font:500 12px/1.2 var(--font-body,system-ui,sans-serif);' +
    'white-space:nowrap;color:var(--ink);opacity:0;translate:-50% 4px;pointer-events:none;' +
    'transition:opacity .25s ease,translate .25s ease}' +
    '.logoloop__item:hover .logoloop__tip{opacity:.8;translate:-50% 0}' +
    '@media (prefers-reduced-motion:reduce){.logoloop__item,.logoloop__item svg,.logoloop__tip{transition:none}}';

  function build() {
    var grid = document.querySelector('#skills .skill-flips');
    if (!grid || document.querySelector('.logoloop-wrap')) return;

    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var wrap = document.createElement('div');
    wrap.className = 'logoloop-wrap';
    var root = document.createElement('div');
    root.className = 'logoloop';
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Marketing, automation and analytics tools');
    root.setAttribute('data-intro', '');
    var track = document.createElement('div');
    track.className = 'logoloop__track';
    root.appendChild(track);
    wrap.appendChild(root);
    grid.parentNode.insertBefore(wrap, grid.nextSibling);

    function makeList(primary) {
      var ul = document.createElement('ul');
      ul.className = 'logoloop__list';
      if (!primary) ul.setAttribute('aria-hidden', 'true');
      LOGOS.forEach(function (l) {
        var li = document.createElement('li');
        li.className = 'logoloop__item';
        li.style.setProperty('--ll-c', l.c);
        li.innerHTML =
          '<svg viewBox="0 0 24 24" role="img" aria-label="' + l.n + '"><path d="' + l.p + '"/></svg>' +
          '<span class="logoloop__tip" aria-hidden="true">' + l.n + '</span>';
        ul.appendChild(li);
      });
      return ul;
    }

    var period = 0, offset = 0, velocity = 0, last = 0, raf = 0;
    var hovered = false, visible = true, glide = false, introDone = false;
    var drag = null;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var reduced = !!(mq && mq.matches);

    function layout() {
      track.innerHTML = '';
      var first = makeList(true);
      track.appendChild(first);
      period = first.getBoundingClientRect().width;
      if (!period) return;
      var copies = Math.max(2, Math.ceil(root.clientWidth / period) + 2);
      for (var i = 1; i < copies; i++) track.appendChild(makeList(false));
      paint();
    }

    function paint() {
      track.style.transform = 'translate3d(' + (-offset).toFixed(2) + 'px,0,0)';
    }

    function frame(now) {
      raf = 0;
      if (!period) return;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      var busy = false;
      if (drag && drag.active) {
        busy = true;
      } else {
        var target = reduced ? 0 : (hovered ? HOVER_SPEED : SPEED);
        var tau = glide ? 0.8 : 0.25;
        velocity += (target - velocity) * (1 - Math.exp(-dt / tau));
        if (glide && Math.abs(velocity - target) < 2) glide = false;
        if (Math.abs(velocity - target) < 0.01) velocity = target;
        offset += velocity * dt;
        if (velocity !== 0 || target !== 0) busy = true;
      }
      offset = ((offset % period) + period) % period;
      paint();
      if (busy && visible) raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (raf || !visible) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    // --- hover pause
    root.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { hovered = true; wake(); } });
    root.addEventListener('pointerleave', function () { hovered = false; wake(); });

    // --- drag / fling
    root.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false, base: 0, samples: [] };
    });
    root.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.active = true;
        drag.base = offset + dx;           // so the row doesn't jump
        velocity = 0; glide = false;
        try { root.setPointerCapture(e.pointerId); } catch (_) {}
        root.setAttribute('data-dragging', '');
      }
      offset = drag.base - dx;
      var t = performance.now();
      drag.samples.push([t, e.clientX]);
      while (drag.samples.length > 2 && t - drag.samples[0][0] > 100) drag.samples.shift();
      wake();
    });
    function endDrag(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (!d.active) return;
      root.removeAttribute('data-dragging');
      try { root.releasePointerCapture(e.pointerId); } catch (_) {}
      var v = 0, s = d.samples, now = performance.now();
      if (!cancelled && s.length > 1) {
        var a = s[0], b = s[s.length - 1];
        if (b[0] > a[0] && now - b[0] < 80) v = Math.max(-4000, Math.min(4000, -((b[1] - a[1]) / (b[0] - a[0])) * 1000));
      }
      velocity = v; glide = Math.abs(v) > 30;
      wake();
    }
    root.addEventListener('pointerup', function (e) { endDrag(e, false); });
    root.addEventListener('pointercancel', function (e) { endDrag(e, true); });
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // --- visibility, resize, reduced motion
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) {
          if (!introDone) {            // staggered fade-in the first time it scrolls into view
            introDone = true;
            root.removeAttribute('data-intro');
            if (!reduced) {
              var items = root.querySelectorAll('.logoloop__item');
              Array.prototype.forEach.call(items, function (el, i) {
                el.style.transitionDelay = (i % LOGOS.length) * 0.06 + 's';
              });
              setTimeout(function () {
                Array.prototype.forEach.call(root.querySelectorAll('.logoloop__item'), function (el) { el.style.transitionDelay = ''; });
              }, 1500);
            }
          }
          wake();
        }
      }, { threshold: 0.1 }).observe(root);
    } else { root.removeAttribute('data-intro'); }

    var lastW = 0;
    function onResize() {
      if (root.clientWidth === lastW) return;
      lastW = root.clientWidth;
      layout(); wake();
    }
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(root);
    else window.addEventListener('resize', onResize);
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { reduced = mq.matches; wake(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });

    layout();
    wake();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
