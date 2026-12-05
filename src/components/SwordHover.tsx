// تأثير «سلاش الساموراي» + بتلات الورد اللي بيظهروا على هوفر أي صورة.
// المكوّن ده مجرد طبقات شفافة؛ الحركة نفسها في globals.css
// وبتشتغل لما يكون الأب عليه كلاس blade-card.
export default function SwordHover() {
  return (
    <>
      {/* شريط ضربة السيف */}
      <span className="blade-sweep" aria-hidden />

      {/* تلات بتلات ورد طايرة */}
      <span className="petal petal-1" aria-hidden />
      <span className="petal petal-2" aria-hidden />
      <span className="petal petal-3" aria-hidden />
    </>
  );
}
