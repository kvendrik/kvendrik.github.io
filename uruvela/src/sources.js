// The sources panel: what the night is built on, and everyone whose work is in it.
const a = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`,
  sk = (t, w, slug) => `<li>${a(t, 'https://sketchfab.com/3d-models/' + slug)} by ${w}</li>`,
  fs = (t, w, id) => a(t, 'https://freesound.org/s/' + id + '/') + ' by ' + w;
export const sources = `<h2>Sources</h2>
<p><i>Old Path White Clouds: Walking in the Footsteps of the Buddha</i> by Thích Nhất Hạnh (Parallax Press) is where this began: a man at the end of his strength, a buffalo boy with an armful of kusha grass, a girl from the village, a tree by a river. Nothing here is quoted from the book, and the game is not connected with its publisher or Plum Village.</p>
<h3>What is known</h3>
<ul>
<li>The early texts’ word for clinging, <i>upādāna</i>, also means fuel, and <i>nibbāna</i> was the ordinary word for a fire going out. The second and third scenes come from that. ${a('Ṭhānissaro Bhikkhu, Mind Like Fire Unbound', 'https://www.accesstoinsight.org/lib/authors/thanissaro/likefire/2-2.html')}</li>
<li>In one discourse the Buddha compares the eightfold path to an ancient path in a forest, found and not made. The last scene walks back along the first. ${a('Nagara Sutta, SN 12.65', 'https://www.accesstoinsight.org/tipitaka/sn/sn12/sn12.065.than.html')}</li>
<li>The bowl is black polished ware of the kind made on the Ganges plain from about 700 to 200 BCE. ${a('Northern Black Polished Ware', 'https://en.wikipedia.org/wiki/Northern_Black_Polished_Ware')}</li>
<li>Sujātā’s village is placed across the river, where a stupa to her still stands. ${a('Sujata Stupa', 'https://en.wikipedia.org/wiki/Sujata_Stupa')}</li>
<li>The stars are the real ones, turned back to their places over Bihar in 528 BCE, one traditional date for this night. The date itself is disputed.</li>
</ul>
<h3>What is imagined</h3>
<p>The people, the path, the fire, the storm and the deer. The deer stands in for the swamp deer of the river grasslands. The sizes, colours and distances are our best guess, not a reconstruction.</p>
<h3>Models</h3>
<p>All changed for the game. ${a('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/')}</p>
<ul>${sk('Human Hand', 'thunk3d.scanner', 'human-hand-b95eb3ba043541eea03e5a8e08049fbe')}${sk('FREE GameReady [FPS Female Arms]', 'BAMEN', 'free-gameready-fps-female-arms-007f5dd998ad4376943ed6fb3dfa2e15')}${sk('Seated Buddhist monk in orange robe', 'Moji', 'seated-buddhist-monk-in-orange-robe-113c19315d7a43d296253129f65410ae')}${sk('Animated Deer', 'igor-lir', 'animated-deer-4cff1e63f4e941198b3d56300b3393b9')}${sk('Water Buffalo', 'kenchoo', 'water-buffalo-52704a4f28eb437694affaed27dec3cb')}${sk('Character Model Buddhist Nun', 'YoungNorris2010', 'character-model-buddhist-nun-b874783342f1445587cc58542c427ea6')}${sk('Indian Village boy', 'Tony Stark (BlenderCrafteded)', 'indian-village-boy-46fe3d95a34c4f38b76cbf3004a53bfc')}</ul>
<h3>Skies, earth, bark and leaves</h3>
<p>Photographed and scanned by ${a('Poly Haven', 'https://polyhaven.com')} (CC0): Amal Kumar, Charlotte Baglioni, Rob Tuytel, Dimitrios Savva, Greg Zaal, Jarod Guest, Sergej Majboroda, Rico Cilliers, James Ray Cock, Jenelle van Heerden and colormass. The pippala tree, its leaves, the grass, the flames and the river were made for the game.</p>
<h3>Sounds</h3>
<p>Field recordings from Freesound, by way of the ${a('FSD50K', 'https://zenodo.org/records/4060432')} collection.</p>
<p>${a('CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/')}, edited: ${[fs('Rice Patty Frogs', 'john9', 215174), fs('Kukoo one call', 'john9', 215175), fs('red_vented_bulbul', 'soundbytez', 114435), fs('Pavo real 01', 'FestaCienciaTecnologia', 195942), fs('coyote calls', 'Ramston', 320544), fs('walking on the earth', 'Taira Komori', 213307), fs('walking in leaves', 'Corsica_S', 27977), fs('Dog Drink 1', 'kwahmah_02', 245024)].join('; ')}.</p>
<p>CC0, with thanks: aumguy (a night in Kerala), SieuAmThanh (koels), edranil (mynas at dusk), Calcuttan (a house crow), tec studios (morning), amholma, alegemaate, SamuelGremaud, elliotlp, miekyj, Montacue, Iamgiorgio, AlexanderChe, 29chaza, Adam_N, Electroviolence, scarbelly25, artfwo, dr19, Kinoton, Bini_trns, Glitchedtones, worthahep88, payattention, JarredGibb, caculo, memuse, EpicWizard, gerardcatala.</p>
<h3>Music</h3>
<p>Written for the game and played by the public-domain samples of Versilian Studios’ Chamber Orchestra 2, Community Edition, recorded by Samulis.</p>
<h3>Type, stars and code</h3>
<p>${a('Spectral', 'https://github.com/productiontype/Spectral')} by Production Type (OFL). Star positions from the Hipparcos catalogue through ${a('d3-celestial', 'https://github.com/ofrohn/d3-celestial')} by Olaf Frohn (BSD). ${a('three.js', 'https://threejs.org')} (MIT).</p>`;
