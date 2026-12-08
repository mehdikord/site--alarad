import type { TourStep } from '../engine';

/** closing step of every page tour: points back at the «مشاهدهٔ راهنما» button */
export const outro = (page: string): TourStep => ({
  target: 'tour-button',
  side: 'bottom',
  align: 'end',
  title: 'پایان راهنما ✅',
  body: `<p>با بخش‌های صفحهٔ <b>${page}</b> آشنا شدید. هر وقت خواستید، با همین دکمهٔ <b>«مشاهدهٔ راهنما»</b> دوباره راهنما را ببینید.</p>`,
});
