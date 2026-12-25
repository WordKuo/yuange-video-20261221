# 看板升级: 赛博打工人3D等距办公室
场景: 等距(isometric)办公室, 九工位网格, 每专员小动物(猫/狗/兔/熊/狐/企鹅/猫头鹰/仓鼠/浣熊)坐电脑前, 3D感CSS/SVG, 打字动画。
状态圆环: 工作中绿/空闲灰蓝/需要你橙/出错红, 环绕工位呼吸动画。
交互: 拖动旋转(rotateX/rotateY), 滚轮/双指缩放, 点工位详情抽屉(任务/卡点/下一步/截止)。
顶部: 全景/老板视角(俯视)/巡视一圈(相机依次聚焦九工位)
底部: 状态计数 工作中x 空闲x 需要你x 出错x, 点击过滤。
数据: 沿用getboard/updatespecialist/markverified/requestcheck/saveverification; 时间Asia/Shanghai。
组件: CyberOffice.tsx (纯CSS transform, 无外部3D库依赖, 可换three.js)
