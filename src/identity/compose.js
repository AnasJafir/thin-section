// Thin Section — identity frames 1–3: the brand layer set on clean stills of the olive film (bg/*.jpg).
import { brand, fig, hook, cap, chip, label, fontsReady } from './overlay.js';
const F = +(new URLSearchParams(location.search).get('f') || 1);
const FR = {
  1: { bg: 'bg/clean_2.4.jpg', draw() {
    brand('001');
    hook('Where does<br>an olive keep<br>its <em>oil?</em>');
  } },
  2: { bg: 'bg/clean_8.5.jpg', draw() {
    brand('001'); fig('01', 'Inside the olive · life size');
    label([315, 855], [430, 440], '01', 'Skin', '1–3% of the fruit');
    label([712, 1020], [1000, 440], '03', 'Stone', '2–4% of the oil');
    label([352, 1052], [252, 1092], '02', 'Flesh', 'holds the oil');
    cap('Almost all of it is in the <b>flesh</b>,<br>in tiny droplets inside the cells.');
  } },
  3: { bg: 'bg/clean_48.jpg', scale: 1.12, draw() {
    brand('001'); fig('05', 'The decanter · cut in two');
    chip('<b>3,000–3,500</b> rpm', { left: 'auto', right: '80px', top: '268px' });
    label([103, 895], [330, 392], '03', 'Oil', 'light: at the centre');
    label([294, 890], [640, 392], '02', 'Water', 'in between');
    label([495, 898], [1000, 392], '01', 'Pomace', 'heavy: at the wall');
    cap('and the <b>oil</b> separates<br>from the water and the solids.');
  } },
}[F];
const img = new Image(); img.src = FR.bg; await img.decode();
Object.assign(img.style, { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', transformOrigin: '50% 100%', transform: `scale(${FR.scale || 1})` });
document.getElementById('stage').appendChild(img);
await fontsReady();
FR.draw();
window.DUR = 1; window.render = () => {}; window.READY = true;
