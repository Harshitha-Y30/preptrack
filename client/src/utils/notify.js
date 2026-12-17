/** Tell the notification bell that topics, tests or the exam changed, so it refreshes right away. */
export const notifyChanged = () => window.dispatchEvent(new Event('preptrack:changed'));
