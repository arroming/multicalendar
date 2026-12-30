/* 요리·손질 그림: 옛날 인쇄 광고처럼 굵은 잉크선 + 납작한 색 */
const INK='#3a2216';
function rng(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const st=(w=2)=>`stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const at=(x,y,a,s,b)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${s})">${b}</g>`;
const disc=(f,i,r=11)=>`<circle r="${r}" fill="${f}" ${st()}/><circle r="${r*.62}" fill="${i}"/>`;
const leaf=c=>`<path d="M0 -17C13 -11 13 8 0 17C-13 8 -13 -11 0 -17Z" fill="${c}" ${st()}/><path d="M0 -12V13M0 -3L6 -8M0 4L-6 -1" fill="none" stroke="#fff6dc" stroke-width="1.5"/>`;
const breadArt=`<path d="M-32 -20C-40 -36 -14 -38 0 -37C14 -38 40 -36 32 -20V30Q32 35 27 35H-27Q-32 35 -32 30Z" fill="#c9833a" ${st(2.5)}/><path d="M-26 -19C-32 -30 -12 -32 0 -31C12 -32 32 -30 26 -19V28H-26Z" fill="#f7dfa6"/>`;
/* 낱개 재료 (0,0 중심) */
const T={
 egg:`<path d="M-24 -4C-26 -20 -8 -27 4 -23C20 -26 30 -10 25 3C28 18 12 26 0 22C-14 28 -28 14 -24 -4Z" fill="#fffaf0" ${st()}/><circle cx="1" cy="-1" r="10.5" fill="#f2a81d" ${st(1.6)}/><path d="M-5 -5Q-2 -9 3 -8" stroke="#fff3c4" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
 scallion:`<circle r="5" fill="#7fae4e" ${st(1.4)}/><circle r="2" fill="#f4f3c8"/>`,
 sesame:`<ellipse rx="2.4" ry="1.5" fill="#fff3d0" stroke="${INK}" stroke-width=".8"/>`,
 cabbage:`<path d="M-15 5C-20 -8 -8 -14 2 -11C14 -14 20 -2 14 7C6 14 -8 13 -15 5Z" fill="#cfdc94" ${st()}/><path d="M-9 4C-2 -2 4 -3 11 -4M0 0L2 8" stroke="#fffbe0" stroke-width="2" fill="none"/>`,
 carrot:disc('#e2752a','#f19a4b',9),
 banana:disc('#f3cf62','#fbeeb5',11)+`<g fill="#8a5a24"><circle cx="-2.5" r="1.1"/><circle cx="2" cy="-2" r="1.1"/><circle cx="1.5" cy="2.5" r="1.1"/></g>`,
 berry:`<path d="M0 14C-16 4 -14 -11 0 -9C14 -11 16 4 0 14Z" fill="#cf2f28" ${st()}/><path d="M-7 -9L0 -13L7 -9L0 -6Z" fill="#6f9a45" ${st(1.3)}/><g fill="#ffe3a3"><circle cx="-4" r="1"/><circle cx="4" cy="1" r="1"/><circle cy="6" r="1"/></g>`,
 potato:`<path d="M-14 -9L4 -14L15 -4L12 10L-6 13L-15 4Z" fill="#edc668" ${st()}/><path d="M-9 -5L3 -9" stroke="#fff0bd" stroke-width="3" stroke-linecap="round"/>`,
 sweetpotato:`<path d="M-17 -8L2 -14L18 -5L14 10L-6 13L-17 5Z" fill="#dc8b2b" ${st()}/><path d="M-15 -7L2 -12L16 -5" stroke="#8d3a4c" stroke-width="4" fill="none"/>`,
 tofu:`<path d="M-17 -10L9 -14L17 -7V10L-9 15L-17 7Z" fill="#fff4d8" ${st()}/><path d="M-17 -10L-9 -3L17 -7M-9 -3V15" fill="none" ${st(1.5)}/>`,
 riceball:`<path d="M0 -28C10 -28 30 10 27 20C24 28 -24 28 -27 20C-30 10 -10 -28 0 -28Z" fill="#fffdf4" ${st(2.5)}/><path d="M-12 26V4H12V26Z" fill="#26382f" ${st()}/><g fill="#d9cba6"><circle cx="-8" cy="-7" r="1.4"/><circle cx="7" cy="-10" r="1.4"/><circle cx="17" cy="8" r="1.4"/><circle cx="-18" cy="9" r="1.4"/></g>`,
 seaweed:`<path d="M-14 -4L13 -7L15 0L-12 5Z" fill="#26382f" ${st(1.4)}/>`,
 lettuce:`<path d="M-24 6C-32 -4 -20 -12 -16 -16C-8 -24 2 -18 6 -20C18 -20 22 -10 26 -4C28 8 16 12 10 16C0 22 -18 18 -24 6Z" fill="#8bb552" ${st()}/><path d="M-16 5C-4 0 8 -4 20 -5M-3 1L-6 -10M7 -3L8 10" stroke="#e6efb4" stroke-width="2" fill="none"/>`,
 pancake:`<g ${st(2.4)}><ellipse cy="16" rx="50" ry="40" fill="#b8702d"/><ellipse cy="6" rx="50" ry="40" fill="#f2cf88"/><ellipse cy="2" rx="49" ry="38" fill="#cd8438"/></g><path d="M-20 -8Q0 -26 24 -10Q34 6 22 16Q20 32 12 18Q-6 22 -12 12Q-26 12 -20 -8Z" fill="#8a4216" opacity=".65"/><path d="M-9 -9L8 -12L12 2L-6 6Z" fill="#ffe486" ${st()}/>`,
 meat:`<path d="M-19 -3C-13 -12 -3 -5 4 -10C12 -13 20 -7 18 1C12 10 3 4 -4 9C-12 12 -20 6 -19 -3Z" fill="#9d4a2c" ${st()}/><path d="M-13 1C-6 -4 2 1 12 -4" stroke="#e8b189" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
 pork:`<path d="M-30 -9Q0 -16 30 -9Q34 0 30 10Q0 15 -30 10Q-34 0 -30 -9Z" fill="#e89a86" ${st()}/><path d="M-29 -4Q0 -11 30 -4M-29 5Q0 0 30 5" stroke="#fff0de" stroke-width="4.4" fill="none"/>`,
 radish:`<path d="M-14 -8L7 -13L15 6L-8 12Z" fill="#fbf7df" ${st()}/><path d="M-7 -3L6 -6" stroke="#d8dfae" stroke-width="2.4"/>`,
 sprout:`<path d="M-15 8C-4 10 2 -4 13 -5" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M-15 8C-4 10 2 -4 13 -5" fill="none" stroke="#fffbe6" stroke-width="2.8" stroke-linecap="round"/><ellipse cx="14" cy="-6" rx="5.5" ry="4" fill="#f0c43f" ${st(1.5)}/>`,
 cucumber:disc('#4f8a48','#dbe9ae',11),
 hobak:disc('#7fa84a','#f2efb5',12)+`<circle r="3" fill="none" stroke="#cfd58a" stroke-width="1.5"/>`,
 omelet:`<path d="M-52 4C-48 -34 48 -36 53 2C46 30 -44 32 -52 4Z" fill="#f5c53d" ${st(2.6)}/><path d="M-38 -4C-24 -20 6 -22 24 -18" stroke="#ffe999" stroke-width="6" fill="none" stroke-linecap="round"/>`,
 ketchup:`<path d="M-30 5L-18 -8L-8 8L4 -8L14 8L27 -6" fill="none" stroke="#c7301e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
 tomato:`<circle r="15" fill="#d3402a" ${st()}/><path d="M0 -11V11M-10 -6L10 6M-10 6L10 -6" stroke="#f6b09a" stroke-width="2.6"/>`,
 kimbap:`<circle r="19" fill="#25362d" ${st()}/><circle r="15.5" fill="#fffdf2"/><rect x="-7" y="-8" width="7" height="7" fill="#f2b62e"/><rect x="1" y="-7" width="7" height="6" fill="#e4722a"/><rect x="-7" y="1" width="6" height="7" fill="#5b8b41"/><rect x="0" y="1" width="8" height="6" fill="#d86a5c"/>`,
 greens:`<path d="M-16 8C-10 -10 -2 -14 3 -4C8 -16 18 -10 14 4C10 12 -4 6 -16 8Z" fill="#4c7d3c" ${st()}/><path d="M-13 6C-4 0 4 2 11 -5" stroke="#a9c974" stroke-width="2" fill="none"/>`,
 garlic:`<path d="M0 -14C5 -8 13 -2 11 6C8 13 -8 13 -11 6C-13 -2 -5 -8 0 -14Z" fill="#fff6e0" ${st()}/><path d="M0 -10V9" stroke="#dcc79c" stroke-width="1.8"/>`,
 chili:`<path d="M-13 -3C-4 -8 8 -7 14 3C5 4 -6 7 -13 3Z" fill="#cf2b1d" ${st(1.7)}/><path d="M-13 0L-18 -4" stroke="#55803a" stroke-width="3" stroke-linecap="round"/>`,
 ricecake:`<rect x="-20" y="-6.5" width="40" height="13" rx="6.5" fill="#ffe9d2" ${st()}/><path d="M-12 -2H8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
 fishcake:`<path d="M-16 11L-13 -11L16 -9L13 12Z" fill="#dba257" ${st()}/><path d="M-9 5L-7 -6M1 6L3 -5" stroke="#b57732" stroke-width="2"/>`,
 dumpling:`<path d="M-18 3C-17 -11 0 -15 9 -10C20 -8 20 6 10 10C0 15 -16 13 -18 3Z" fill="#fff5da" ${st()}/><path d="M-9 0C-2 -5 4 3 11 -2" stroke="#e2cfa2" stroke-width="2" fill="none"/>`,
 shrimp:`<path d="M11 -11C-8 -18 -20 -2 -11 10C-7 16 1 16 5 12C-3 9 -6 3 -2 -2C2 -6 8 -4 12 -2Z" fill="#ee8f6d" ${st()}/><path d="M-12 -5L-5 -1M-13 4L-6 3M-4 -13L-1 -6" stroke="#fff0dc" stroke-width="2.4"/><path d="M5 12L12 9L10 17Z" fill="#d9552f" ${st(1.4)}/>`,
 mushroom:`<path d="M-16 0C-15 -18 15 -18 16 0Z" fill="#a66a3c" ${st()}/><path d="M-5 0H5L7 14H-7Z" fill="#f8e6c2" ${st()}/><circle cx="-5" cy="-7" r="2" fill="#e9c79c"/><circle cx="5" cy="-6" r="1.6" fill="#e9c79c"/>`,
 chicken:`<path d="M-22 -6C-20 -20 4 -22 14 -11C20 -4 20 4 28 9C32 7 35 11 32 14C34 18 29 20 26 16C16 16 10 17 0 17C-14 18 -24 8 -22 -6Z" fill="#b8652a" ${st()}/><path d="M-14 -6C-10 -13 0 -14 6 -10" stroke="#eeb46a" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
 napa:`<path d="M-9 20L-13 -8C-12 -22 12 -22 13 -8L9 20Z" fill="#d5df9a" ${st()}/><path d="M-3 19L-4 -8M3 19L4 -8" stroke="#fffce8" stroke-width="3.4"/>`,
 fish:`<path d="M-46 0C-32 -20 10 -22 30 -3L50 -17L46 2L50 19L30 4C10 22 -32 20 -46 0Z" fill="#7d9aa6" ${st(2.5)}/><path d="M-44 2C-28 17 8 17 28 3C8 7 -26 8 -44 2Z" fill="#f3ead0"/><circle cx="-31" cy="-3" r="3" fill="#fff" ${st(1.5)}/><path d="M-14 -12L-9 -3M-3 -13L2 -3M9 -11L13 -2" stroke="#2f4d5c" stroke-width="3" fill="none"/>`,
 salmon:`<path d="M-22 -8Q0 -16 22 -8Q25 4 20 11Q0 6 -20 11Q-25 4 -22 -8Z" fill="#ee8250" ${st()}/><path d="M-14 -8L-10 7M-3 -11L0 6M9 -10L11 7" stroke="#ffd9bd" stroke-width="2.6"/>`,
 lemon:disc('#f1c62d','#fcefa0',14)+`<path d="M0 -8V8M-7 -4L7 4M-7 4L7 -4" stroke="#f1c62d" stroke-width="1.8"/>`,
 squid:`<circle r="13" fill="#f3cdb8" ${st()}/><circle r="6" fill="#a8301b" ${st(1.6)}/>`,
 sausage:`<rect x="-18" y="-8" width="36" height="16" rx="8" fill="#c94a35" ${st()}/><path d="M-7 -6L-3 6M4 -6L8 6" stroke="#f3b49c" stroke-width="2.4"/>`,
 cheese:`<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#f7c33a" ${st()}/><path d="M-12 -12H6" stroke="#ffe89a" stroke-width="3" stroke-linecap="round"/>`,
 patty:`<ellipse rx="25" ry="20" fill="#7c3d20" ${st(2.3)}/><path d="M-13 -9C-5 -14 6 -13 12 -8" stroke="#c98350" stroke-width="4" fill="none" stroke-linecap="round"/>`,
 eggroll:`<rect x="-17" y="-14" width="34" height="28" rx="10" fill="#f6cb49" ${st(2.3)}/><path d="M-9 4C-11 -8 9 -9 9 1C9 8 -3 7 -2 1" fill="none" stroke="#c98a1c" stroke-width="2.2"/><circle cx="6" cy="8" r="1.7" fill="#55803a"/><circle cx="-10" cy="-6" r="1.7" fill="#e2752a"/>`,
 anchovy:`<path d="M-13 0C-6 -5 5 -4 10 0L15 -4L14 4L10 1C4 5 -7 4 -13 0Z" fill="#c3a878" ${st(1.3)}/><circle cx="-9" cy="-.5" r="1" fill="${INK}"/>`,
 pizza:`<circle r="52" fill="#d3402a" ${st(2.5)}/><path d="M-40 -14C-30 -44 24 -46 40 -16C52 14 22 44 -6 42C-40 40 -48 12 -40 -14Z" fill="#fbd77a"/>`+[[-18,-18],[17,-22],[22,14],[-10,20],[-30,6],[3,-2]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="7.5" fill="#c94a35" ${st(1.7)}/>`).join(''),
 'jeon-red':`<path d="M-54 2C-56 -34 -20 -52 8 -48C42 -48 56 -18 52 8C52 40 14 52 -10 50C-38 48 -54 28 -54 2Z" fill="#d9622c" ${st(2.6)}/><path d="M-34 -12L-14 -20M4 -26L24 -18M-20 14L4 8M16 10L34 18M-8 32L12 30" stroke="#f7c79a" stroke-width="6" stroke-linecap="round"/>`,
 'jeon-gold':`<path d="M-54 2C-56 -34 -20 -52 8 -48C42 -48 56 -18 52 8C52 40 14 52 -10 50C-38 48 -54 28 -54 2Z" fill="#c98327" ${st(2.6)}/><path d="M-42 2C-42 -26 -16 -40 6 -37C32 -37 42 -14 40 6C40 30 12 40 -8 38C-30 37 -42 22 -42 2Z" fill="#f3cd6c"/>`,
 cookie:`<circle r="21" fill="#cf9048" ${st(2.3)}/><g fill="#4b2716"><circle cx="-8" cy="-7" r="3.4"/><circle cx="7" cy="-9" r="2.8"/><circle cx="9" cy="6" r="3.6"/><circle cx="-6" cy="9" r="3"/><circle r="2.4"/></g>`,
 apple:`<path d="M0 -8C-8 -16 -19 -8 -17 4C-15 14 -7 18 0 14C7 18 15 14 17 4C19 -8 8 -16 0 -8Z" fill="#cc3426" ${st()}/><path d="M0 -8Q1 -15 5 -18" fill="none" ${st(2.4)}/><path d="M4 -14Q12 -20 16 -14Q10 -9 4 -14Z" fill="#6f9a45" ${st(1.3)}/><path d="M-11 -2Q-10 -7 -6 -8" stroke="#ffc9b0" stroke-width="3" fill="none" stroke-linecap="round"/>`,
 mint:at(-5,0,-40,.6,leaf('#6d9c4c'))+at(6,0,40,.6,leaf('#6d9c4c')),
 onion:`<path d="M0 -20C4 -12 20 -8 18 5C15 18 -15 18 -18 5C-20 -8 -4 -12 0 -20Z" fill="#dda250" ${st()}/><path d="M-3 -10C-10 -2 -9 8 -4 14M4 -10C10 -2 9 8 5 14" fill="none" stroke="#a8692a" stroke-width="1.8"/>`,
 avocado:`<path d="M0 -20C9 -20 17 0 16 9C14 22 -14 22 -16 9C-17 0 -9 -20 0 -20Z" fill="#48702f" ${st()}/><path d="M0 -14C6 -14 12 1 11 8C9 16 -9 16 -11 8C-12 1 -6 -14 0 -14Z" fill="#dfe59a"/><circle cy="6" r="6" fill="#8a5227" ${st(1.5)}/>`,
 corn:`<path d="M-7 -5Q0 -11 7 -5Q8 5 0 9Q-8 5 -7 -5Z" fill="#f6c832" ${st(1.6)}/><path d="M-3 -4Q0 -7 3 -4" stroke="#fff0b0" stroke-width="2" fill="none"/>`,
 broccoli:`<path d="M-4 2H4L6 17H-6Z" fill="#b9cf7e" ${st()}/><path d="M-17 2C-22 -8 -10 -14 -7 -13C-4 -21 8 -20 9 -13C18 -14 21 -3 15 3C8 7 -10 7 -17 2Z" fill="#4c7d3c" ${st()}/><g fill="#82ad58"><circle cx="-8" cy="-5" r="2"/><circle cx="2" cy="-11" r="2"/><circle cx="9" cy="-4" r="2"/></g>`,
 eggplant:`<path d="M-24 6C-20 -8 6 -14 20 -8C28 -2 24 8 14 10C0 14 -18 16 -24 6Z" fill="#5b3560" ${st()}/><path d="M-16 5C-6 -2 8 -3 17 0C14 7 -6 10 -16 5Z" fill="#f0dfae"/>`,
 pineapple:`<path d="M-14 9L-8 -12Q2 -16 12 -11L17 8Q2 16 -14 9Z" fill="#f4cb3c" ${st()}/><path d="M-6 -8L-4 8M4 -10L7 8M-10 0L13 -2" stroke="#d3962a" stroke-width="2"/>`,
 paprika:`<path d="M-17 6C-12 -10 8 -14 17 -4C8 -3 -4 0 -9 10Z" fill="#e8432b" ${st()}/><path d="M-10 3C-5 -5 4 -8 10 -6" stroke="#ffb29a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
 pumpkin:`<path d="M-20 -6C-8 6 8 6 20 -6C18 12 8 18 0 18C-8 18 -18 12 -20 -6Z" fill="#f0a02c" ${st()}/><path d="M-20 -4C-17 12 -8 18 0 18C8 18 17 12 20 -4" fill="none" stroke="#4f7a3a" stroke-width="4"/>`,
 toast:breadArt,
 leek:`<path d="M-7 -4L-34 -34M0 -6L-6 -42M6 -4L20 -40" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M-7 -4L-34 -34M0 -6L-6 -42M6 -4L20 -40" stroke="#6f9a45" stroke-width="7" stroke-linecap="round"/><path d="M-9 -8H9L7 34H-7Z" fill="#fffbe6" ${st()}/><path d="M-8 -6H8L7 8H-7Z" fill="#c6d98c"/><path d="M-5 35L-8 42M0 35V43M5 35L8 42" ${st(1.6)}/>`,
 wcarrot:`<path d="M-4 -20C-14 -36 -18 -30 -8 -18M0 -20C-4 -40 6 -40 2 -20M4 -20C14 -36 18 -28 8 -18" fill="#6f9a45" ${st(1.8)}/><path d="M-13 -16C-10 -24 10 -24 13 -16C13 0 6 26 0 36C-6 26 -13 0 -13 -16Z" fill="#e2752a" ${st()}/><path d="M-10 -8H-2M10 2H3M-6 10H0" stroke="#a84a15" stroke-width="2" stroke-linecap="round"/>`,
 wcucumber:`<path d="M-9 -30C-4 -37 6 -37 9 -30C13 -10 12 14 8 30C4 37 -5 37 -9 30C-13 14 -13 -10 -9 -30Z" fill="#4f8a48" ${st()}/><path d="M-3 -24V22M4 -20V26" stroke="#a9c974" stroke-width="2" stroke-dasharray="7 5"/>`,
 whobak:`<path d="M-4 -30H5L4 -40H-3Z" fill="#8a7a3c" ${st()}/><path d="M-10 -30H10C13 -8 17 10 13 28C8 38 -8 38 -13 28C-17 10 -13 -8 -10 -30Z" fill="#8bb552" ${st()}/><path d="M-5 -24C-7 0 -8 14 -5 28M5 -24C7 0 8 14 5 28" stroke="#d5e39a" stroke-width="2.4" fill="none"/>`,
 wcabbage:`<path d="M-30 4C-36 -20 -12 -34 4 -30C26 -32 38 -10 30 10C24 32 -22 34 -30 4Z" fill="#cfdc94" ${st(2.3)}/><path d="M-26 8C-10 6 2 -6 6 -28M-10 28C-2 12 14 0 32 0M-20 -16C-10 -14 -2 -10 2 -4" fill="none" stroke="#7fa04e" stroke-width="2.4" stroke-linecap="round"/>`,
 wradish:`<path d="M-4 -24C-22 -44 -20 -28 -8 -20M0 -24C-6 -46 8 -46 3 -24M5 -24C22 -44 20 -28 9 -20" fill="#6f9a45" ${st(1.8)}/><path d="M-18 -18C-12 -27 12 -27 18 -18C22 4 16 26 0 36C-16 26 -22 4 -18 -18Z" fill="#fffbe6" ${st()}/><path d="M-18 -16C-12 -26 12 -26 18 -16L19 -6H-19Z" fill="#b9cf7c" opacity=".8"/>`
};
const COUNT={scallion:11,sesame:16,carrot:5,sprout:11,meat:6,anchovy:13,noodle:1,shrimp:5,chili:5,seaweed:5,garlic:5,greens:7,cabbage:7,potato:5,sweetpotato:7,tofu:5,ricecake:7,squid:6,dumpling:6,radish:5,mushroom:4,hobak:5,cucumber:5,chicken:4,fishcake:5,sausage:5,napa:8,kimbap:7,eggroll:5,cookie:5,banana:4,berry:3,apple:3,tomato:4,egg:1,patty:3,salmon:5,pork:5,lemon:2,lettuce:3,mint:1,cheese:1,avocado:4,corn:13,broccoli:4,eggplant:5,pineapple:5,paprika:6,pumpkin:5};
const BIG={pancake:1,omelet:1,pizza:1,'jeon-red':1,'jeon-gold':1,fish:1};
function noodles(R){let s='';for(let i=0;i<13;i++){const x=100+(R()-.5)*42,y=100+(R()-.5)*42,r=14+R()*24;const d=`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r*.7).toFixed(0)}" transform="rotate(${(R()*180).toFixed(0)} 100 100)" fill="none"`;s+=`${d} stroke="${INK}" stroke-width="5.4"/>${d} stroke="#ffedbd" stroke-width="3"/>`;}return s;}
function dish(r,cls=''){
 const parts=(r.art||'P:#e9c07a').split(' ');const [v,baseIn]=parts[0].split(':');const items=parts.slice(1);const R=rng(r.id+'x');
 let base=baseIn||(v==='P'?'#fff3d6':v==='W'?'#d7a662':'#f3dcae');let s='',rad=50;
 s+=`<ellipse cx="104" cy="112" rx="88" ry="82" fill="${INK}" opacity=".16"/>`;
 if(v==='B')s+=`<circle cx="100" cy="100" r="82" fill="#fffaf0" ${st(3)}/><circle cx="100" cy="100" r="74" fill="none" stroke="#2f6386" stroke-width="4"/><circle cx="100" cy="100" r="62" fill="${base}" ${st(2.5)}/>`;
 else if(v==='K')s+=`<g ${st(3)}><rect x="6" y="84" width="188" height="32" rx="14" fill="#4a3428"/><circle cx="100" cy="100" r="80" fill="#5a4030"/></g><circle cx="100" cy="100" r="64" fill="${base}" ${st(2.5)}/><path d="M42 58A72 72 0 0 1 98 28" fill="none" stroke="#a8836a" stroke-width="4" stroke-linecap="round"/>`;
 else if(v==='Q')s+=`<g ${st(3)}><rect x="4" y="82" width="192" height="36" rx="18" fill="#a52a1b"/><circle cx="100" cy="100" r="82" fill="#c93a26"/></g><circle cx="100" cy="100" r="67" fill="${base}" ${st(2.5)}/><path d="M39 57A75 75 0 0 1 97 25" fill="none" stroke="#f3a48c" stroke-width="4" stroke-linecap="round"/>`;
 else if(v==='W'){s+=`<rect x="16" y="28" width="168" height="148" rx="16" fill="#c08a48" ${st(3)}/><path d="M30 52H122M44 74H168M28 122H98M112 150H170M36 148H70" stroke="#96622c" stroke-width="2.4" stroke-linecap="round"/><circle cx="168" cy="44" r="6" fill="#f6e9cc" ${st(2)}/>`;rad=52;}
 else if(v==='G')return glass(base,items,R,cls);
 else {s+=`<circle cx="100" cy="100" r="86" fill="#fffaf0" ${st(3)}/><circle cx="100" cy="100" r="79" fill="none" stroke="#c8321f" stroke-width="3"/><circle cx="100" cy="100" r="73" fill="none" stroke="#c8321f" stroke-width="1.4"/>`;if(baseIn)s+=`<path d="M46 98C42 62 76 44 104 47C140 46 160 74 155 104C156 138 122 156 96 152C64 154 46 130 46 98Z" fill="${base}" ${st(2.5)}/>`;rad=44;}
 let ringPhase=R()*6.28;
 const fin=['scallion','sesame'];const main=items.filter(i=>!fin.includes(i)),tail=items.filter(i=>fin.includes(i));
 const multi=main.filter(i=>i!=='rice'&&i!=='noodle'&&!BIG[i]);
 main.forEach(it=>{
  if(it==='rice'){s+=v==='P'?`<path d="M52 96C50 66 84 52 104 62C124 72 118 124 96 134C70 138 54 122 52 96Z" fill="#fffdf4" ${st(2.3)}/>`:`<circle cx="100" cy="100" r="54" fill="#fffdf4" ${st(2)}/>`;for(let i=0;i<20;i++)s+=`<ellipse cx="${(66+R()*46).toFixed(0)}" cy="${(74+R()*52).toFixed(0)}" rx="3" ry="1.5" fill="#dccfa9" transform="rotate(${(R()*50-25).toFixed(0)} 100 100)"/>`;return;}
  if(it==='noodle'){s+=noodles(R);return;}
  if(BIG[it]){s+=at(100,it==='fish'?92:100,it==='fish'?-14:0,1.05,T[it]);return;}
  if(it==='toast'){s+=at(78,94,-12,1.02,T.toast)+at(120,108,9,1.02,T.toast);return;}
  if(it==='riceball'){s+=at(66,82,-6,1,T.riceball)+at(130,88,7,1,T.riceball)+at(98,132,0,1,T.riceball);return;}
  if(it==='egg'){const big=multi.length>3?.95:1.25;s+=at(multi.length>1?104:100,98,R()*30-15,big,T.egg);return;}
  if(it==='ketchup'){s+=at(100,98,0,1,T.ketchup);return;}
  if(it==='cheese'){s+=at(100,96,12,.95,T.cheese);return;}
  let n=COUNT[it]||4;const k=multi.indexOf(it);const crowd=multi.length>2?.78:1;
  if(['kimbap','cookie','eggroll','patty','pork','napa'].includes(it)){ // 가지런히
    for(let i=0;i<n;i++){const a=i/n*6.283+.4;const rr=n>6&&i===n-1?0:(it==='pork'?26:it==='patty'?28:it==='eggroll'?32:it==='napa'?34:36);
      const m=n>6?n-1:n;const b=i/m*6.283+.4;s+=it==='pork'?at(100,64+i*17,-8,1.05,T.pork):at(100+Math.cos(b)*rr,100+Math.sin(b)*rr,it==='napa'?b*57.3+90:R()*24-12,it==='napa'?1.15:1,T[it]);}return;}
  // 재료별 부채꼴 자리에 모아 담기
  const a0=ringPhase+k/Math.max(1,multi.length)*6.283,span=6.283/Math.max(1,multi.length);
  for(let i=0;i<n;i++){const a=multi.length>1?a0+(R()-.5)*span*.95:i/n*6.283+R()*.5;const d=multi.length>1?rad*(.32+R()*.5):rad*(i%3===0?.22:.68);
    s+=at(100+Math.cos(a)*d,100+Math.sin(a)*d,R()*360*(it==='mushroom'||it==='apple'||it==='berry'?.1:1),crowd,T[it]||'');}
 });
 tail.forEach(it=>{for(let i=0;i<COUNT[it];i++){const a=R()*6.283,d=Math.sqrt(R())*rad*.95;s+=at(100+Math.cos(a)*d,100+Math.sin(a)*d,R()*180,.9,T[it]);}});
 return `<svg class="dish ${cls}" viewBox="0 0 200 200" aria-hidden="true">${s}</svg>`;
}
function glass(c,items,R,cls){
 let s=`<ellipse cx="104" cy="182" rx="54" ry="9" fill="${INK}" opacity=".18"/><path d="M52 34H148L136 178Q135 182 130 182H70Q65 182 64 178Z" fill="#fffaf0" ${st(3)}/><path d="M57 62H143L134 173H66Z" fill="${c}"/>`;
 [[82,92],[116,112],[88,138],[112,154]].forEach(([x,y],i)=>s+=at(x,y,R()*60-30,1,T[items[i%items.length]]||''));
 s+=`<path d="M66 48L74 160" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/><path d="M118 74L134 12" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M118 74L134 12" stroke="#fffaf0" stroke-width="7" stroke-linecap="round"/><path d="M118 74L134 12" stroke="#c8321f" stroke-width="7" stroke-dasharray="7 8"/>`+at(94,60,0,1,T[items[0]]);
 return `<svg class="dish ${cls}" viewBox="0 0 200 200" aria-hidden="true">${s}</svg>`;
}
/* 손질 장면 */
function scene(kind,food){
 const f=T[food]||T.meat;const big={toast:.8,riceball:.8,wcabbage:.75,leek:.8,wcarrot:.85,wcucumber:.85,whobak:.8,wradish:.8,garlic:1.8,chili:1.9,sprout:1.7,tomato:1.6,apple:1.5,greens:1.7,mushroom:1.6}[food]||(BIG[food]?.8:1.25);const F=(x,y,a=0,k=1)=>at(x,y,a,big*k,f);
 const table=`<rect width="240" height="160" fill="#f7e2ae"/><rect y="122" width="240" height="38" fill="#8fb59b"/><path d="M0 122H240" ${st(2.5)}/>`;
 const bag=(inner,lab)=>`<rect x="52" y="24" width="136" height="116" rx="8" fill="#eaf3ee" ${st(2.6)}/><path d="M52 40H188" stroke="#2f6386" stroke-width="5"/>${inner}${lab||''}<path d="M64 54V126" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
 const arrow=(x,y,a)=>at(x,y,a,1,`<path d="M-16 0H12M4 -9L14 0L4 9" fill="none" stroke="#c8321f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
 const hand=(x,y,a)=>at(x,y,a,1,`<path d="M-14 34V6C-14 -2 -12 -20 -8 -20C-3 -20 -4 -8 -3 -3C-3 -14 -2 -27 3 -27C8 -27 6 -12 7 -4C8 -14 10 -21 14 -20C19 -18 16 -4 16 4C22 -4 27 -1 24 5C20 14 15 22 14 34Z" fill="#f6c79f" ${st(2.3)}/><rect x="-18" y="32" width="36" height="22" fill="#c8321f" ${st(2.3)}/>`);
 const S={
  wipe:table+F(96,96)+F(140,100,20)+`<path d="M92 66L170 58L186 112L108 120Z" fill="#fffdf4" ${st(2.5)}/><path d="M104 76L172 69M112 106L178 99" stroke="#8fb59b" stroke-width="3" stroke-dasharray="4 6"/>`+hand(150,70,16),
  cut:table+`<rect x="34" y="66" width="156" height="66" rx="10" fill="#c98f4b" ${st(2.6)}/>`+F(76,98)+F(116,98,8)+F(154,102,-10)+at(140,58,28,1,`<path d="M-54 -12H22V12H-38Q-54 6 -54 -12Z" fill="#dfe6e2" ${st(2.5)}/><rect x="22" y="-10" width="46" height="15" rx="5" fill="#c8321f" ${st(2.5)}/>`),
  bag:table+bag(F(98,76)+F(142,78,12)+F(100,112,-8)+F(144,112,4)),
  air:table+bag(F(98,84)+F(142,104,12),hand(176,96,-70))+arrow(120,14,-90),
  grid:table+bag(`<rect x="66" y="52" width="108" height="78" fill="${{garlic:'#fff1c9',patty:'#b8644a'}[food]||'#e3b15f'}" ${st(2)}/><path d="M102 52V130M138 52V130M66 78H174M66 104H174" ${st(2.4)}/>`)+at(196,64,24,1,`<path d="M0 -50V40M8 -50L5 40" stroke="#9a5f2a" stroke-width="5" stroke-linecap="round"/>`),
  label:table+bag(F(98,112)+F(144,112,14),`<rect x="78" y="50" width="86" height="38" fill="#fffdf4" ${st(2.2)}/><path d="M88 62H152M88 76H130" stroke="#c8321f" stroke-width="4" stroke-linecap="round"/>`)+at(182,58,38,1,`<path d="M-4 -34H6V14L1 24L-4 14Z" fill="#1f4e6b" ${st(2.2)}/>`),
  box:table+`<path d="M46 62H194L184 134H56Z" fill="#eaf3ee" ${st(2.6)}/>`+F(88,98)+F(122,102,10)+F(154,98,-6)+`<path d="M46 62H194L184 134H56Z" fill="#fff" opacity=".28"/><rect x="38" y="42" width="164" height="20" rx="6" fill="#c8321f" ${st(2.6)}/>`,
  stand:table+`<path d="M78 44H162V136Q162 142 156 142H84Q78 142 78 136Z" fill="#eaf3ee" ${st(2.6)}/>`+F(102,76,-6)+F(136,78,8)+F(104,110,4)+F(138,112,-4)+`<path d="M81 126H159V139H81Z" fill="#fffdf4" ${st(1.6)}/><rect x="70" y="28" width="100" height="18" rx="6" fill="#e9b83a" ${st(2.6)}/><path d="M90 56V116" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  soak:table+`<path d="M38 66H202C198 116 172 142 120 142C68 142 42 116 38 66Z" fill="#fffaf0" ${st(2.6)}/><path d="M48 76H192C186 112 164 132 120 132C76 132 54 112 48 76Z" fill="#9cc7cf"/>`+F(92,92)+F(126,104,10)+F(154,90,-8)+`<path d="M50 78Q66 70 82 78T114 78T146 78T190 78" fill="none" stroke="#fff" stroke-width="4"/><path d="M44 92H196" stroke="#2f6386" stroke-width="3" opacity=".6"/>`,
  wash:table+`<path d="M104 0V20H146Q160 20 160 36V46H142V40H86V20" fill="#dfe6e2" ${st(2.6)}/><path d="M145 48V104M151 48V110M157 48V104" stroke="#6fa9b8" stroke-width="4" stroke-linecap="round"/><path d="M36 92H204L190 140H50Z" fill="#fffaf0" ${st(2.6)}/>`+F(104,92)+F(144,96,12),
  wrap:table+F(74,84)+`<path d="M108 58L196 50L208 104L118 116Z" fill="#eaf3ee" ${st(2.6)}/>`+F(158,84)+`<path d="M108 58L196 50L208 104L118 116ZM120 66L196 100M116 106L190 56" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="3"/>`+arrow(102,92,0),
  dry:table+`<path d="M30 26H210" stroke="#9a5f2a" stroke-width="6" stroke-linecap="round"/><path d="M80 26V54M122 26V66M164 26V54" ${st(2.4)}/>`+F(80,72)+F(122,84)+F(164,72)+`<path d="M24 104C50 94 66 114 92 104M150 108C174 98 190 118 216 106" stroke="#2f6386" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  peel:table+F(106,84,0,1.35)+hand(168,76,-40)+at(70,60,0,1,`<path d="M0 0C-14 -4 -22 8 -34 2" fill="none" stroke="#c8321f" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/>`),
  salt:table+F(88,106)+F(140,108,8)+at(150,40,-140,1,`<path d="M-13 -20H13L16 22H-16Z" fill="#fffaf0" ${st(2.4)}/><path d="M-13 -20Q0 -38 13 -20Z" fill="#dfe6e2" ${st(2.4)}/>`)+[...Array(9)].map((_,i)=>`<circle cx="${96+i%3*16}" cy="${62+(i/3|0)*10}" r="2.4" fill="#fff" stroke="${INK}"/>`).join(''),
  fridge:`<rect width="240" height="160" fill="#f7e2ae"/><rect x="58" y="8" width="124" height="148" rx="14" fill="#8fb59b" ${st(3)}/><rect x="70" y="20" width="100" height="122" rx="6" fill="#fffaf0" ${st(2.4)}/><path d="M70 82H170" ${st(2.4)}/>`+F(100,58)+F(140,60,8)+F(102,116)+F(142,116,-8),
  freeze:`<rect width="240" height="160" fill="#c5dcdc"/><rect x="26" y="36" width="188" height="112" rx="12" fill="#fffaf0" ${st(3)}/><rect x="38" y="48" width="164" height="88" rx="5" fill="#8fbccb" ${st(2.2)}/>`+[0,1,2,3,4].map(i=>`<g transform="translate(${54+i*30} 60)"><rect width="22" height="70" rx="3" fill="#eaf3ee" ${st(2.2)}/><rect x="4" y="8" width="14" height="13" fill="#fffdf4" stroke="${INK}" stroke-width="1.4"/><g transform="translate(11 46) scale(.42)">${BIG[food]?at(0,0,90,.8,f):f}</g></g>`).join('')+`<g stroke="#1f4e6b" stroke-width="3" stroke-linecap="round">${[[40,18],[120,18],[200,18]].map(([x,y])=>`<path d="M${x-9} ${y}H${x+9}M${x-5} ${y-8}L${x+5} ${y+8}M${x+5} ${y-8}L${x-5} ${y+8}"/>`).join('')}</g>`
 };
 return `<svg class="scene" viewBox="0 0 240 160" aria-hidden="true">${S[kind]||S.box}</svg>`;
}
const icon=(n)=>{const P={
 home:'<path d="M3 11L12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',plan:'<rect x="4" y="4" width="16" height="17" rx="1"/><path d="M8 2v4M16 2v4M4 10h16M8 14h3M8 17h6"/>',
 shop:'<path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6M9 13v4M15 13v4"/>',prep:'<path d="M3 14L16 3c3 3 2 7-1 9l-4 3zM9 16l-5 5"/>',
 cook:'<path d="M4 10h16v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6c0-2 2-2 2-4M14 6c0-2 2-2 2-4"/>',diary:'<path d="M5 3h14v18H5zM9 3v18M12 8h4M12 12h4"/>',
 ig:'<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.6 7.4h.01"/>',yt:'<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
 swap:'<path d="M4 8h13l-4-4M20 16H7l4 4"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',unlock:'<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
 check:'<path d="M4 13l5 5L20 6"/>',x:'<path d="M5 5l14 14M19 5L5 19"/>',plus:'<path d="M12 4v16M4 12h16"/>',left:'<path d="M15 4l-8 8 8 8"/>',right:'<path d="M9 4l8 8-8 8"/>',cam:'<path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="4"/>',gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'
 };return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]||''}</svg>`;};
