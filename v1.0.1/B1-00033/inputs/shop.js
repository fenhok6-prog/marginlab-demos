// 独立题目输入。价为整数分，尺寸为厘米，余量为整箱。
(function (root) {
  const shop = {
    cartonsFree: 6, freight: 1800,
    sizes: {
      L: {edge: 20, pack: 12},
      S: {edge: 15, pack: 16}
    },
    // 每个规格依次为箱价、两批当前存量。批号以花号 + 规格 + 01/02 组成。
    goods: [
      {id:'01', name:'蓝岸花窗', color:'蓝系', art:'iris', note:'钴蓝花瓣围住一颗金黄花心，转角处藏着半扇拱窗。', L:[8900,5,12], S:[7200,8,4]},
      {id:'02', name:'青橄榄', color:'绿系', art:'olive', note:'橄榄叶沿对角线舒展，转一圈，叶尖便围成新的花环。', L:[9600,4,10], S:[7600,6,9]},
      {id:'03', name:'日落回廊', color:'暖系', art:'arch', note:'陶红与杏黄相叠，交错的拱门像傍晚的骑楼。', L:[8200,6,7], S:[6500,9,0]},
      {id:'04', name:'潮汐', color:'蓝系', art:'tide', note:'海水蓝弧线一层层涨起，转角相接时围出一池碧水。', L:[9900,7,3], S:[8000,5,7]},
      {id:'05', name:'金盏', color:'暖系', art:'sun', note:'明亮的金盏花从砖角绽开，细碎的种子落在花瓣间。', L:[9300,5,9], S:[6900,4,8]},
      {id:'06', name:'松影', color:'绿系', art:'pine', note:'墨绿和浅青沿折线交织，四片对拼就能找到一颗星。', L:[8700,8,5], S:[7100,3,6]}
    ],
    rooms: [
      {name:'玄关',area:24000,waste:0},
      {name:'前厅',area:2800,waste:0},
      {name:'壁龛',area:2000,waste:0}
    ]
  }
  if(typeof module !== 'undefined') module.exports=shop
  else root.TileShopInput=shop
})(globalThis)
