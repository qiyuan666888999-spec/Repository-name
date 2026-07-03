// 抽奖配置：仅 3 个奖品，没有其它选项
window.WHEEL_CONFIG = {
  onceOnly: true, // true = 每个浏览器只能抽一次；false = 可反复抽
  prizes: [
    { key: "fan", name: "风扇", icon: "🌀", probability: 70, color: "#f5bd27" },
    { key: "cooler", name: "冷风机", icon: "💨", probability: 20, color: "#238b3d" },
    { key: "ac", name: "空调", icon: "❄️", probability: 10, color: "#1260bf" }
  ]
};
