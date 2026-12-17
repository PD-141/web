// 12 chòm sao hoàng đạo hiện ngẫu nhiên trên nền trời:
// sao bật sáng -> tơ mỏng nối lần lượt -> hạt tụ lại thành hình tượng trưng -> tan ra
// Hình tượng trưng là ký hiệu cung, vẽ bằng nét trong GLYPHS
(function (App) {
  const TAU = Math.PI * 2;

  // Toạ độ sao và đường nối dựng từ dữ liệu trời thật (d3-celestial, giấy phép BSD): bắc ở trên, đông bên trái
  // stars: [x, y, cấp sao] - toạ độ trong khung 100x100; links: thứ tự nối (chỉ số sao)
  const SIGNS = [
    { /* Bạch Dương */ stars: [[6.0,21.7,3.6],[71.7,50.0,2.0],[91.9,67.9,2.6],[94.0,78.3,3.9]],
      links: "0-1-2-3" },
    { /* Kim Ngưu */ stars: [[6.0,30.3,3.0],[45.8,45.7,0.9],[50.6,47.5,3.4],[56.5,48.2,3.6],[54.4,43.0,3.8],[50.7,38.4,3.5],[15.6,10.0,1.6],[69.3,56.8,3.4],[92.3,63.7,3.7],[67.9,74.7,3.9],[94.0,65.5,3.6],[86.4,90.0,4.3]],
      links: "0-1-2-3-4-5-6,3-7-8-9,8-10-11" },
    { /* Song Tử */ stars: [[94.0,48.2,3.3],[85.9,48.7,2.9],[64.7,38.5,3.1],[38.7,16.7,4.4],[17.3,8.8,1.6],[6.0,24.7,1.2],[14.6,30.2,4.1],[29.1,52.1,3.5],[45.1,58.4,4.0],[72.3,75.9,1.9],[64.8,91.2,3.4],[30.6,75.5,3.6]],
      links: "0-1-2-3-4-5-6-7-8-9-10,7-11" },
    { /* Cự Giải */ stars: [[26.6,82.1,4.3],[42.0,53.9,3.9],[43.5,39.0,4.7],[40.2,6.0,4.0],[73.4,94.0,3.5]],
      links: "0-1-2-3,1-4" },
    { /* Sư Tử */ stars: [[79.7,71.4,1.4],[80.0,56.9,3.5],[70.8,47.9,2.0],[32.7,45.1,2.6],[6.0,61.0,2.1],[31.7,60.4,3.3],[72.8,37.2,3.4],[88.8,28.6,3.9],[94.0,35.0,3.0]],
      links: "0-1-2-3-4-5-0,2-6-7-8" },
    { /* Xử Nữ */ stars: [[94.0,36.7,4.0],[91.7,46.3,3.6],[77.3,51.1,3.9],[66.7,52.6,2.7],[53.0,60.5,4.4],[45.7,71.4,1.0],[21.1,61.6,4.1],[7.7,61.2,3.9],[56.7,28.6,2.9],[59.9,43.2,3.4],[41.1,51.0,3.4],[28.0,46.8,4.2],[6.0,46.0,3.7]],
      links: "0-1-2-3-4-5-6-7,8-9-3,4-10-11-12" },
    { /* Thiên Bình */ stars: [[59.2,74.6,3.2],[73.8,35.3,2.8],[46.9,6.0,2.6],[27.6,29.5,3.9],[27.5,86.9,3.6],[26.2,94.0,3.7]],
      links: "0-1-2-3-4-5,1-3" },
    { /* Bọ Cạp */ stars: [[92.3,30.5,2.9],[92.4,17.2,2.3],[88.8,6.0,2.6],[73.4,27.0,2.9],[66.3,29.8,1.1],[60.6,36.3,2.8],[48.9,59.0,2.3],[47.7,73.1,3.0],[45.9,89.4,3.6],[33.9,93.2,3.3],[16.4,94.0,1.9],[7.6,84.2,3.0],[10.7,79.6,2.4],[16.4,71.5,1.6]],
      links: "0-1-2,1-3-4-5-6-7-8-9-10-11-12-13" },
    { /* Nhân Mã */ stars: [[77.3,71.4,3.1],[73.9,63.6,1.8],[77.2,49.8,2.7],[73.6,35.9,2.8],[84.7,23.2,3.8],[38.2,94.0,4.0],[36.9,82.0,4.0],[49.5,48.7,2.6],[61.1,40.0,3.2],[18.9,87.6,4.1],[13.5,67.5,4.4],[12.9,39.5,4.7],[25.8,34.1,4.6],[33.7,32.5,5.0],[40.6,34.6,4.9],[54.6,37.7,2.0],[87.1,52.7,3.0],[46.6,41.9,3.3],[48.1,23.7,3.8],[44.4,21.5,2.9],[38.6,15.2,4.9],[35.6,11.9,3.9],[35.3,6.0,4.5],[53.1,21.7,3.5],[55.5,26.8,4.9]],
      links: "0-1-2-3-4,5-6-7-8-3,9-10-11-12-13-14-15-8-2-16-1-7-17-15-18-19-20-21-22,18-23-24-15" },
    { /* Ma Kết */ stars: [[94.0,21.3,4.3],[90.2,30.4,3.0],[81.9,42.4,4.8],[64.6,72.1,4.1],[59.3,78.7,4.1],[26.9,60.8,3.8],[6.0,36.3,2.9],[12.9,38.1,3.7],[30.3,38.0,4.3],[46.1,39.4,4.1]],
      links: "0-1-2-3-4-5-6-7-8-9-0" },
    { /* Bảo Bình */ stars: [[94.0,50.5,3.8],[91.4,49.2,4.7],[71.5,41.2,2.9],[54.0,30.0,3.0],[45.8,32.2,3.9],[42.1,29.4,3.6],[38.7,29.6,4.0],[30.0,45.1,3.7],[17.1,48.7,4.4],[22.5,73.5,3.7],[53.4,57.9,4.3],[48.2,45.3,4.2],[43.9,26.5,4.8],[15.7,71.7,4.0],[6.0,67.5,4.8]],
      links: "0-1-2-3-4-5-6-7-8-9,2-10,3-11,5-12,13-8-14" },
    { /* Song Ngư */ stars: [[31.4,32.7,4.7],[32.8,21.7,4.5],[29.1,27.2,4.7],[32.1,39.8,4.7],[22.2,50.6,3.6],[14.9,62.6,4.3],[6.0,75.0,3.8],[10.3,74.3,4.6],[16.5,69.9,4.5],[22.1,68.8,4.8],[30.2,66.2,5.2],[35.4,65.7,4.3],[42.3,66.4,4.4],[66.3,67.6,4.0],[75.8,69.7,4.1],[81.7,68.0,4.3],[85.6,69.9,5.0],[87.3,74.0,3.7],[82.6,78.3,5.0],[75.0,77.4,4.5],[72.8,74.1,5.0],[94.0,72.6,4.5]],
      links: "0-1-2-0-3-4-5-6-7-8-9-10-11-12-13-14-15-16-17-18-19-20-14,17-21" }
  ];

  let canvas;
  let ctx;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let clock = 0;
  let last = 0;
  let queue = [];
  const shows = [];
  const sprite = document.createElement("canvas");

  const random = (a, b) => a + Math.random() * (b - a);
  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const ease = (v) => v * v * (3 - 2 * v);

  function makeSprite() {
    sprite.width = sprite.height = 32;
    const g = sprite.getContext("2d");
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.2, "rgba(210,232,255,.85)");
    glow.addColorStop(1, "rgba(150,185,255,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);
  }

  // Ký hiệu 12 cung (U+2648–U+2653) lấy nét từ font Noto Sans Symbols (giấy phép OFL),
  // khung 100x100, đúng thứ tự trong SIGNS. Riêng Ma Kết là một nét liền vẽ tay.
  const GLYPHS = [
    "M46.8 83.3V38.5Q46.8 30.8 43.1 26.5Q39.4 22.3 32.7 22.3Q28.6 22.3 25.4 24.3Q22.2 26.3 20.4 29.6Q18.5 33 18.5 37.3Q18.5 41.2 20.3 44.4Q22 47.5 25 49.3Q28 51.1 31.6 51.1V56.7Q26 56.7 21.5 54.2Q17 51.7 14.5 47.3Q12 43 12 37.3Q12 31.1 14.6 26.5Q17.1 22 21.8 19.3Q26.5 16.7 32.7 16.7Q39.4 16.7 43.7 19.8Q47.9 22.8 50 29.4Q52.1 22.8 56.4 19.8Q60.6 16.7 67.3 16.7Q73.5 16.7 78.1 19.3Q82.8 22 85.4 26.5Q88 31.1 88 37.3Q88 43 85.5 47.3Q83 51.7 78.5 54.2Q74.1 56.7 68.4 56.7V51.1Q72.1 51.1 75.1 49.3Q78.1 47.5 79.8 44.4Q81.5 41.2 81.5 37.3Q81.5 33 79.6 29.6Q77.8 26.2 74.6 24.3Q71.5 22.3 67.3 22.3Q60.6 22.3 56.9 26.6Q53.2 30.9 53.2 38.5V83.3Z",
    "M50 87.5Q44.8 87.5 40.1 85.4Q35.5 83.4 31.9 79.9Q28.4 76.4 26.4 71.7Q24.4 67.1 24.4 61.8Q24.4 57.2 25.9 53Q27.4 48.9 30.3 45.4Q33.2 41.9 37.1 39.7Q33.9 37.5 31.3 34.8Q28.8 32.1 27.1 28.8Q24.9 24.3 23 22.1Q21.1 20 18.6 19.3Q16.2 18.6 12 18.6V12.5Q16.5 12.5 20.4 13Q24.3 13.5 27 16.4Q28.4 17.8 29.6 19.4Q30.8 21.1 31.8 23Q33.8 26.8 36.2 30.1Q38.7 33.4 42.2 34.8Q45.8 36.2 50 36.2Q54.1 36.2 57.8 34.5Q61.5 32.8 64 29.7Q65.2 28 66.3 26.3Q67.4 24.7 68.3 22.9Q70.1 19.4 73.1 16.4Q76 13.4 80 13Q82 12.8 84 12.7Q86 12.5 88 12.5V18.6Q83.9 18.6 81.5 19.3Q79 20 77.1 22.1Q75.2 24.2 73 28.7Q71.3 31.9 68.7 34.7Q66.1 37.4 62.8 39.7Q66.8 41.9 69.7 45.4Q72.6 48.9 74.1 53Q75.6 57.2 75.6 61.8Q75.6 67.2 73.6 71.8Q71.6 76.5 68.1 80Q64.5 83.5 59.9 85.5Q55.2 87.5 50 87.5ZM50 80.1Q55 80.1 59.2 77.7Q63.4 75.2 65.8 71Q68.3 66.8 68.3 61.8Q68.3 56.8 65.8 52.6Q63.4 48.5 59.2 46Q55 43.5 50 43.5Q45.1 43.5 40.8 46Q36.6 48.5 34.2 52.6Q31.7 56.8 31.7 61.8Q31.7 66.8 34.2 71Q36.6 75.2 40.8 77.7Q45.1 80.1 50 80.1Z",
    "M15.8 88V82.3Q18.8 81.1 21.9 80.2Q25 79.3 28.2 78.7V21.3Q24.4 20.5 21.3 19.6Q18.2 18.7 15.8 17.7V12Q23.2 15 31.8 16.5Q40.3 18 50 18Q69.4 18 84.2 12V17.7Q78.9 20 71.8 21.4V78.7Q75 79.3 78 80.2Q81.1 81.1 84.2 82.3V88Q75.9 84.8 67.7 83.4Q59.5 82 50 82Q40.8 82 32.5 83.4Q24.2 84.8 15.8 88ZM34.6 77.5Q38.3 76.8 42.1 76.6Q46 76.3 50 76.3Q54 76.3 57.9 76.6Q61.7 76.8 65.4 77.5V22.6Q61.6 23.2 57.7 23.4Q53.8 23.7 50 23.7Q46.1 23.7 42.2 23.4Q38.4 23.2 34.6 22.6Z",
    "M30.7 53.5Q22.1 53.5 17.1 49.1Q12 44.7 12 37.3Q12 32.6 14.3 28.9Q16.5 25.1 21.1 22.7Q25.7 20.3 33.2 19Q40.6 17.7 50.9 17.7Q57.1 17.7 63.8 18.7Q70.5 19.7 76.8 21.5Q83.1 23.3 88 25.5V31.8Q80 28 70.2 25.9Q60.3 23.9 50.9 23.9Q47.6 23.9 45 24.1Q42.5 24.2 40.6 24.7Q44.4 25.3 46.9 28.8Q49.4 32.2 49.4 37.3Q49.4 44.7 44.4 49.1Q39.3 53.5 30.7 53.5ZM49.1 82.3Q44.2 82.3 38.9 81.6Q33.7 80.9 28.7 79.8Q23.7 78.7 19.4 77.3Q15.1 75.9 12 74.5V68.2Q20 71.9 29.6 74Q39.2 76.1 49.1 76.1Q52.7 76.1 55.2 75.9Q57.8 75.7 59.4 75.3Q55.7 74.9 53.2 71.4Q50.6 67.9 50.6 62.7Q50.6 57.8 52.9 54.2Q55.2 50.5 59.4 48.5Q63.6 46.5 69.3 46.5Q77.9 46.5 82.9 50.9Q88 55.3 88 62.7Q88 67.4 85.7 71Q83.5 74.7 79 77.2Q74.4 79.7 67 81Q59.5 82.3 49.1 82.3ZM30.7 47.7Q36 47.7 39.2 44.9Q42.5 42.1 42.5 37.3Q42.5 32.6 39.2 29.8Q36 27 30.7 27Q25.2 27 22.1 29.8Q19 32.6 19 37.3Q19 42.1 22.2 44.9Q25.4 47.7 30.7 47.7ZM69.3 73Q74.8 73 77.9 70.2Q81 67.4 81 62.7Q81 58 78 55.1Q74.9 52.3 69.3 52.3Q63.8 52.3 60.7 55.1Q57.5 58 57.5 62.7Q57.5 67.4 60.7 70.2Q63.9 73 69.3 73Z",
    "M69.3 88Q63.9 88 60.8 84.6Q57.7 81.2 57.7 75.2Q57.7 71.4 58.9 66.8Q60.2 62.2 62.5 56.7Q64.9 51.2 66.1 45.9Q67.3 40.7 67.3 35.5Q67.3 29.9 65.5 25.9Q63.6 21.9 60.4 19.7Q57.2 17.5 53 17.5Q47 17.5 43.3 21.6Q39.6 25.6 39.6 32.7Q39.6 34.5 39.8 36.2Q40.1 37.8 40.5 39.3Q44.3 39.8 47.2 42Q50.1 44.2 51.8 47.4Q53.5 50.6 53.5 54.3Q53.5 58.4 51.5 61.9Q49.4 65.3 46 67.4Q42.6 69.5 38.3 69.5Q34.2 69.5 30.8 67.4Q27.3 65.3 25.2 61.9Q23.2 58.4 23.2 54.3Q23.2 50.9 24.5 47.9Q25.9 45 28.4 42.8Q31 40.6 34.3 39.7Q33.8 38.1 33.6 36.4Q33.3 34.7 33.3 32.8Q33.3 26.8 35.8 22.1Q38.3 17.4 42.9 14.7Q47.4 12 53.5 12Q59.5 12 64.1 14.9Q68.6 17.8 71.1 23Q73.6 28.2 73.6 35.2Q73.6 38.8 73.1 42.5Q72.7 46.2 71.4 50.6Q70.1 55 67.7 60.9Q65.9 65.3 64.9 68.8Q64 72.4 64 75.1Q64 78.3 65.7 80.1Q67.4 81.9 70.2 81.9Q71.6 81.9 72.7 81.6Q73.9 81.3 74.9 80.8L76.8 86.1Q75.1 87 73.3 87.5Q71.4 88 69.3 88ZM38.3 63.3Q40.8 63.3 42.9 62.1Q44.9 60.9 46.1 58.8Q47.4 56.7 47.4 54.3Q47.4 51.9 46.1 49.8Q44.9 47.7 42.9 46.5Q40.8 45.3 38.3 45.3Q36 45.3 33.9 46.5Q31.9 47.8 30.6 49.8Q29.3 51.9 29.3 54.3Q29.3 56.7 30.6 58.8Q31.8 60.8 33.8 62.1Q35.9 63.3 38.3 63.3Z",
    "M64.9 88Q63.4 86.7 62.1 84.3Q60.9 81.9 60.1 78.4Q56.9 80.2 53.8 81.3Q50.7 82.4 47.5 82.9V77.6Q50.7 77.1 53.6 76Q56.5 75 59.3 73.3Q59.2 72 59.2 70.6Q59.1 69.3 59.1 67.8V27Q59.1 24 58.4 21Q57.8 18 56.6 16.2Q55.7 17 54.4 18.6Q53.1 20.2 51.8 22.2Q50.5 24.2 49.3 26.3Q48.1 28.3 47.3 30.1Q46.5 31.8 46.4 32.8V70.9H40.6V28.3Q40.6 25.2 40 22.1Q39.4 19.1 38.1 16.2Q37.2 17 35.9 18.6Q34.7 20.2 33.3 22.2Q32 24.2 30.8 26.3Q29.6 28.3 28.8 30.1Q28 31.8 27.9 32.8V70.9H22.1V27.6Q22.1 25.6 21.7 23.3Q21.3 20.9 20.5 18.1Q19.6 15.2 18.4 12H22.8Q23.9 13.8 25.1 16.7Q26.3 19.5 27.4 23.5Q28.1 22.1 29.7 19.9Q31.2 17.8 32.9 15.6Q34.7 13.4 36.1 12H41Q42.5 14.1 43.9 17.5Q45.2 20.8 45.7 23.5Q46.5 22 48 19.9Q49.6 17.8 51.4 15.6Q53.3 13.5 54.8 12H59.7Q62.5 15.8 63.7 19.5Q64.9 23.2 64.9 27.3V34.2Q65.9 32.1 67.9 29.7Q69.9 27.3 71.5 25.9H76.3Q78.7 28.8 80.2 33.8Q81.6 38.9 81.6 45.1Q81.6 51 79.7 56.5Q77.9 62 74.3 66.7Q70.7 71.4 65.4 75.2Q66 78.9 67.3 82Q68.6 85.1 71.1 88ZM64.9 69.3Q68.4 66.2 70.8 62.4Q73.3 58.6 74.5 54.2Q75.8 49.8 75.8 45.1Q75.8 40.2 75.2 36.5Q74.5 32.8 73.2 30.2Q72.2 31.1 70.9 32.8Q69.6 34.5 68.4 36.4Q67.2 38.3 66.3 40.1Q65.3 41.8 64.9 42.9Z",
    "M12 60.5V54.1H36.2Q32.8 51.5 30.8 47.3Q28.7 43.2 28.7 39.2Q28.7 33.4 31.5 28.7Q34.4 24 39.2 21.2Q44.1 18.4 50 18.4Q55.9 18.4 60.7 21.2Q65.5 24 68.4 28.7Q71.3 33.4 71.3 39.2Q71.3 43.1 69.3 47.2Q67.4 51.3 63.8 54.1H88V60.5H54.3V53.5Q57.4 52.5 59.8 50.3Q62.2 48.1 63.5 45.2Q64.9 42.4 64.9 39.2Q64.9 34.9 63 31.5Q61 28.2 57.6 26.2Q54.3 24.3 50 24.3Q45.7 24.3 42.4 26.3Q39 28.3 37 31.6Q35.1 35 35.1 39.2Q35.1 42.4 36.5 45.3Q37.9 48.2 40.3 50.3Q42.7 52.5 45.7 53.5V60.5ZM12 81.6V75.3H87.9V81.6Z",
    "M74.4 88 75.9 81.9H72.2Q66 81.9 62.4 79.4Q58.8 76.8 57.2 71.4Q55.6 66 55.6 57.2V27.3Q55.6 24.3 55 21.2Q54.3 18.1 53.1 16.3Q52.2 17 50.9 18.7Q49.6 20.3 48.2 22.4Q46.9 24.4 45.7 26.5Q44.5 28.6 43.7 30.4Q42.9 32.2 42.7 33.2V72H36.8V28.5Q36.8 25.4 36.2 22.3Q35.6 19.2 34.3 16.3Q33.1 17.3 31.4 19.5Q29.8 21.7 28.1 24.4Q26.5 27.1 25.3 29.5Q24.1 31.9 23.9 33.2V72H18V27.9Q18 25.9 17.6 23.5Q17.2 21.1 16.3 18.2Q15.5 15.3 14.2 12H18.7Q19.9 13.8 21.1 16.7Q22.3 19.6 23.4 23.7Q24.1 22.2 25.7 20.1Q27.2 17.9 29 15.7Q30.8 13.4 32.3 12H37.2Q38.7 14.2 40.1 17.6Q41.5 21 42 23.7Q42.8 22.2 44.4 20Q46 17.9 47.9 15.7Q49.7 13.5 51.3 12H56.2Q59.1 15.9 60.3 19.6Q61.5 23.4 61.5 27.6V57.2Q61.5 64.7 62.6 68.9Q63.6 73.1 66 74.9Q68.3 76.7 72.2 76.7H75.9L74.4 70.5L85.8 79.3Z",
    "M17 87.9 12 82.8 36.1 58.6 21.5 44.3 26.5 39.3 40.9 53.8 75.3 19.2H39.4V12.1H85.8L88 14.2V60.5H80.8V23.8L46 58.7L60.7 73.4L55.7 78.4L41.1 63.7Z",
    "M17 24 C25 17 32 22 34 32 L44 66 C46 46 51 20 63 20 C74 20 73 36 69 50 C65 64 67 80 77 80 C86 80 90 71 86 64 C81 56 70 58 66 67 C61 78 55 87 42 85",
    "M14.7 45.7 12 40.7 34.2 27.4 39.6 37.7 56.7 27.1 62.5 37.7 79.5 27.1 88 42.8 83.1 45.7 77.4 35.2 60.4 45.7 54.6 35.2 37.5 45.7 31.7 35.2ZM14.7 72.9 12 67.8 34.2 54.6 39.6 64.9 56.7 54.3 62.5 64.9 79.5 54.3 88 70 83.1 72.9 77.4 62.4 60.4 72.9 54.6 62.4 37.5 72.9 31.7 62.4Z",
    "M18 88Q24.5 79.3 28 70.7Q31.6 62 32.1 53.5H14V47.1H32.1Q31.5 38.3 27.9 29.5Q24.4 20.8 17.9 12H25.4Q32 19.9 35.5 28.6Q39 37.4 39.5 47.1H60.5Q61.1 37.2 64.6 28.5Q68 19.9 74.6 12H82.1Q75.6 20.7 72 29.5Q68.4 38.3 67.9 47.1H86V53.5H67.9Q68.4 61.9 72 70.6Q75.5 79.2 82 88H74.6Q67.9 80.2 64.5 71.6Q61 63 60.5 53.5H39.5Q39 63.1 35.5 71.8Q32 80.4 25.4 88Z"
  ];

  // Vẽ ký hiệu phát sáng ra ảnh đệm rồi lấy mẫu các điểm làm đích cho hạt
  function load(sign) {
    if (sign.art) return sign.art;
    const img = document.createElement("canvas");
    img.width = img.height = 320;
    const pen = img.getContext("2d");
    pen.translate(64, 64);
    pen.scale(1.92, 1.92);
    const path = new Path2D(GLYPHS[SIGNS.indexOf(sign)]);
    pen.shadowColor = "#8a6cff";
    pen.shadowBlur = 22;
    pen.fillStyle = pen.strokeStyle = "#b3a2ff";
    pen.lineWidth = 6;
    pen.lineCap = pen.lineJoin = "round";
    const paint = () => (sign === SIGNS[9] ? pen.stroke(path) : pen.fill(path));
    paint();
    pen.shadowBlur = 8;
    pen.fillStyle = pen.strokeStyle = "#ebe6ff";
    paint();
    const art = { img, dots: [] };
    const w = 110;
    const h = Math.round((w * art.img.height) / art.img.width);
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    const g = temp.getContext("2d");
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h).data;
    const bright = [];
    for (let i = 0; i < w * h; i += 1) {
      const light = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.5 + data[i * 4 + 2] * 0.2;
      if (data[i * 4 + 3] > 150 && light > 110) bright.push(i);
    }
    art.dots = Array.from({ length: Math.min(520, bright.length) }, () => {
      const i = bright[Math.floor(Math.random() * bright.length)];
      return {
        x: (i % w) / w,
        y: Math.floor(i / w) / h,
        at: Math.random(),
        size: random(2.2, 5),
        phase: random(0, TAU),
        dx: random(-0.16, 0.16),
        dy: random(-0.2, 0.1)
      };
    });
    sign.art = art;
    return art;
  }

  function edges(links) {
    return links.split(",").flatMap((chain) => {
      const ids = chain.split("-").map(Number);
      return ids.slice(1).map((to, i) => [ids[i], to]);
    });
  }

  function nextSign() {
    if (!queue.length) queue = SIGNS.slice().sort(() => Math.random() - 0.5);
    return queue.pop();
  }

  // Đặt chòm sao ở hai bên trên màn rộng để không đè lên nội dung giữa trang
  function spawn(slot, delay) {
    const sign = nextSign();
    const wide = width > 900;
    const size = wide ? Math.min(Math.max(width * 0.2, 200), 300) : Math.min(width * 0.68, 280);
    const x = wide
      ? (slot === 0 ? random(16, Math.max(17, width * 0.24 - size * 0.6)) : random(Math.min(width - size - 17, width * 0.76 - size * 0.4), width - size - 16))
      : random(10, width - size - 10);
    const y = random(110, Math.max(111, height - size - 60));
    shows[slot] = { sign, size, x, y, start: clock + delay, edges: edges(sign.links), art: load(sign) };
  }

  function dot(x, y, size, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = Math.min(alpha, 1);
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }

  // Trả về true khi chòm sao đã tan hết
  function draw(show) {
    const t = clock - show.start;
    if (t < 0) return false;
    if (t > 15) return true;

    const { sign, size, x, y, art } = show;
    const k = size / 100;
    const gone = ease(clamp((t - 11.5) / 3.5));
    const fade = 1 - gone;
    const pos = sign.stars.map(([sx, sy, mag]) => [x + sx * k, y + sy * k, mag]);

    // Tơ mỏng nối lần lượt từng cặp sao
    const drawn = clamp((t - 1.6) / 3.4) * show.edges.length;
    // Tơ mờ bớt khi hình đã hiện để không rối
    ctx.globalAlpha = 0.6 * fade * (1 - 0.3 * clamp((t - 6) / 2));
    ctx.strokeStyle = "#cfe4ff";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    show.edges.forEach(([a, b], i) => {
      const part = clamp(drawn - i);
      if (!part) return;
      const [ax, ay] = pos[a];
      const [bx, by] = pos[b];
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * part, ay + (by - ay) * part);
    });
    ctx.stroke();

    // Hạt bay vào đúng chỗ, hình hiện rõ dần, cuối cùng tan thành hạt
    const w = size * 1.3;
    const h = (w * art.img.height) / art.img.width;
    const left = x + (size - w) / 2;
    const top = y + (size - h) / 2;
    const solid = ease(clamp((t - 6.2) / 2.2)) * (1 - clamp((t - 11.5) / 1.8));
    if (solid > 0) {
      ctx.globalAlpha = 0.75 * solid; // độ rõ của ký hiệu
      ctx.drawImage(art.img, left, top, w, h);
    }
    const formed = clamp((t - 4.2) / 3.2);
    art.dots.forEach((p) => {
      const born = ease(clamp((formed * 1.6 - p.at) / 0.6));
      if (!born) return;
      const away = 1 - born + gone;
      const twinkle = 0.6 + 0.4 * Math.sin(clock * 2.4 + p.phase);
      const alpha = born * twinkle * fade * (0.7 - 0.45 * solid);
      dot(left + (p.x + p.dx * away) * w, top + (p.y + p.dy * away) * h, p.size, alpha);
    });

    // Sao chính lấp lánh, có tia chữ thập
    pos.forEach(([px, py, mag], i) => {
      // Sao càng sáng (cấp sao càng nhỏ) thì vẽ càng to
      const scale = Math.min(Math.max(1.35 - mag * 0.17, 0.5), 1.15);
      const born = clamp((t - (i / pos.length) * 1.6) / 0.8);
      if (!born) return;
      const twinkle = 0.75 + 0.25 * Math.sin(clock * 3 + i * 1.9);
      const r = 9 * twinkle * scale;
      dot(px, py, 16 * twinkle * scale, born * fade);
      ctx.globalAlpha = 0.7 * born * fade * twinkle;
      ctx.fillStyle = "#fff";
      ctx.fillRect(px - r, py - 0.4, r * 2, 0.8);
      ctx.fillRect(px - 0.4, py - r, 0.8, r * 2);
    });

    return false;
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    ctx.clearRect(0, 0, width, height);
    const slots = width > 900 ? 2 : 1;
    shows.length = slots;
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < slots; i += 1) {
      if (!shows[i]) spawn(i, i * 6 + 0.5);
      if (draw(shows[i])) spawn(i, random(1, 3));
    }
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function run() {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    canvas = document.getElementById("constellations");
    ctx = canvas.getContext("2d");
    makeSprite();
    resize();
    let lastWidth = width;
    window.addEventListener("resize", () => {
      resize();
      // Chỉ đặt lại vị trí khi đổi chiều rộng (thanh địa chỉ điện thoại co giãn chiều cao)
      if (width !== lastWidth) shows.length = 0;
      lastWidth = width;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else run();
    });
    run();
  }

  App.constellations = { start };
})(window.App = window.App || {});
