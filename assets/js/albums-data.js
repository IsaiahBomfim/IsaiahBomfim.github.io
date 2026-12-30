/* Albums on repeat. The order here is the order on the page; swap, add or remove freely.
   why    optional "why I love it" line, hidden while it's empty
   cover  address of the artwork; a labelled placeholder shows while it's empty
   dark   background behind the big title     color  background behind the cover (keep it dark
          enough for white text)
   show   false = not on the page yet */
window.ALBUMS = [
  { title: 'NEVER ENOUGH', artist: 'Daniel Caesar', year: '2023', show: true,
    about: "Love, doubt and growing up, and the feeling that what you have still isn't quite enough. Soft on the surface, heavy underneath.",
    why: '', link: 'https://music.apple.com/us/album/never-enough/1681329711', cover: '',
    dark: '#0a0a2c', color: '#1f2d9c' },
  { title: 'Blonde', artist: 'Frank Ocean', year: '2016', show: true,
    about: "Memory, youth and people who come and go. It feels less like a story and more like flipping through someone's old thoughts.",
    why: '', link: 'https://music.apple.com/us/album/blonde/1146195596', cover: '',
    dark: '#1d1411', color: '#6a4f43' },
  { title: 'Friday Night Lights', artist: 'J. Cole', year: '2010 mixtape', show: false,
    about: "Being hungry and overlooked. Cole raps like someone who knows he's ready and is waiting for everyone else to notice.",
    why: '', link: 'https://music.apple.com/us/album/friday-night-lights/1782159762', cover: '',
    dark: '#14161a', color: '#3a4654' },
  { title: 'good kid, m.A.A.d city', artist: 'Kendrick Lamar', year: '2012', show: false,
    about: 'One teenager in Compton, told like a short film. Peer pressure, family, faith, and trying to stay a good kid in a hard place.',
    why: '', link: 'https://music.apple.com/us/album/good-kid-m-a-a-d-city/1471277623', cover: '',
    dark: '#17130d', color: '#5c4a2e' },
  { title: 'House of Balloons', artist: 'The Weeknd', year: '2011 mixtape', show: false,
    about: 'The party and the emptiness after it. Dark, hazy R&B where the fun never quite feels fun.',
    why: '', link: 'https://music.apple.com/us/album/house-of-balloons-original/1558941834', cover: '',
    dark: '#101010', color: '#444444' }
];
