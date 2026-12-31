/* Albums on repeat. The order here is the order on the page; swap, add or remove freely.
   why    optional "why I love it" line, hidden while it's empty
   link   the album's Apple Music page. The cover and Apple's badge both go there.
   cover  Apple Music's own artwork address, with {size} where the size goes. Apple allows its
          artwork only next to its badge, so keep the two together. Empty = a labelled placeholder.
   color  the background; keep it dark enough for white text
   show   false = not on the page yet */
window.ALBUMS = [
  { title: 'NEVER ENOUGH', artist: 'Daniel Caesar', year: '2023', show: true,
    about: "Love, doubt and growing up, and the feeling that what you have still isn't quite enough. Soft on the surface, heavy underneath.",
    why: '', link: 'https://music.apple.com/us/album/never-enough/1681329711',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/91/30/85/9130858b-bc2c-ec38-cf9f-864befea4374/23UMGIM38673.rgb.jpg/{size}bb.jpg',
    color: '#1f2d9c' },
  { title: 'Blonde', artist: 'Frank Ocean', year: '2016', show: true,
    about: "Memory, youth and people who come and go. It feels less like a story and more like flipping through someone's old thoughts.",
    why: '', link: 'https://music.apple.com/us/album/blonde/1146195596',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/45/68/bb4568f3-68cd-619d-fbcb-4e179916545d/BlondCover-Final.jpg/{size}bb.jpg',
    color: '#6a4f43' },
  { title: 'Friday Night Lights', artist: 'J. Cole', year: '2010 mixtape', show: true,
    about: "Being hungry and overlooked. Cole raps like someone who knows he's ready and is waiting for everyone else to notice.",
    why: '', link: 'https://music.apple.com/us/album/friday-night-lights/1782159762',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/0e/b7/ee/0eb7eebf-6c7c-72b6-f522-2039c8f68723/24UM1IM32292.rgb.jpg/{size}bb.jpg',
    color: '#143b66' },
  { title: 'good kid, m.A.A.d city', artist: 'Kendrick Lamar', year: '2012', show: true,
    about: 'One teenager in Compton, told like a short film. Peer pressure, family, faith, and trying to stay a good kid in a hard place.',
    why: '', link: 'https://music.apple.com/us/album/good-kid-m-a-a-d-city/1471277623',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9a/50/a1/9a50a1d8-01c2-2504-8d99-3f2fc7e5c2ff/12UMGIM52988.rgb.jpg/{size}bb.jpg',
    color: '#56532f' },
  { title: 'House of Balloons', artist: 'The Weeknd', year: '2011 mixtape', show: true,
    about: 'The party and the emptiness after it. Dark, hazy R&B where the fun never quite feels fun.',
    why: '', link: 'https://music.apple.com/us/album/house-of-balloons-original/1558941834',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/31/18/fa/3118fab0-90ea-2ae5-cf6c-bc64054ab9e3/21UMGIM21449.rgb.jpg/{size}bb.jpg',
    color: '#444444' }
];
