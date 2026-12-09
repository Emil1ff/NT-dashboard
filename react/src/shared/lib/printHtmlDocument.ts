export async function printHtmlDocument(html: string, title: string): Promise<void> {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.sandbox.add('allow-same-origin', 'allow-modals');
  frame.style.cssText = 'position:fixed;left:-10000px;width:1px;height:1px;border:0';
  frame.srcdoc = html;

  await new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      frame.remove();
      reject(new Error(title));
    }, 30000);

    frame.addEventListener(
      'load',
      () => {
        const printWindow = frame.contentWindow;
        window.clearTimeout(timeout);
        if (!printWindow) {
          frame.remove();
          reject(new Error(title));
          return;
        }
        printWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
        try {
          printWindow.focus();
          printWindow.print();
          resolve();
        } catch (error) {
          frame.remove();
          reject(error);
        } finally {
          window.setTimeout(() => frame.remove(), 60000);
        }
      },
      { once: true }
    );

    document.body.append(frame);
  });
}
