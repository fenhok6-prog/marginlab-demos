/* 独立输入。行号向下、列号向右，从左上角 0,0 开始。 */
(function (root) {
  'use strict'
  const dataset = {
    moves: { D:[0,1], R:[1,0], U:[0,-1], L:[-1,0] },
    toll: { S:1, '.':1, G:1, D:1, K:1, 9:9 },
    levels: [
      {name:'道岔口',intro:'走上方近路，或带钥匙绕过施工区。',grid:['S..9..G','.###D#.','..K...#']},
      {name:'检修井',intro:'取钥匙后原路折返，持钥可反复开门。',grid:[
        'S..D.9..G',
        '##.#.###.',
        'K..#..D..',
        '##.#.###.',
        '...#...9.'
      ]},
      {name:'末班车库',intro:'盘点施工区的位置，找出用时最短的穿行路线。',grid:[
        'S..9....D.G',
        '.#.#..#.#.#',
        '.#..9.#.#..',
        '.####.#.##.',
        '...D..#..9.',
        '.#.####.##.',
        'K#.....9...'
      ]}
    ],
    audits:{
      fork:{name:'取钥折返',intro:'取到钥匙后，重新经过同一个岔口。',grid:['S.DG','#K##']},
      blocked:{name:'断路检验',intro:'找不到钥匙。请选择其他关卡。',grid:['S.DG','#.##']}
    }
  }
  if (typeof module === 'object') module.exports=dataset
  else root.NightInput=dataset
})(globalThis)
