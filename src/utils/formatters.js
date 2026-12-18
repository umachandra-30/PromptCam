export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function countWords(text) {
  if (!text || !text.trim()) return 0
  return text.trim().split(/\s+/).length
}

export const SAMPLE_SCRIPTS = [
  {
    id: 'product-demo',
    label: 'Product Keynote',
    content: `Welcome everyone, and thank you for joining us today.

For the past year, our team has been focused on a single question: how can we make recording video presentations feel effortless, natural, and completely distraction-free?

Today, we are excited to introduce PromptCam — a modern teleprompter and video studio built directly into your browser.

Notice how easy it is to maintain natural eye contact with the camera while your script glides smoothly at your preferred pace. You can adjust the scroll speed in real time, pause with a single keystroke, or even mirror the text for studio glass setups.

When you're ready, hit Start & Auto-Record. After a quick three-second countdown, your script begins scrolling and your recording starts automatically in sync.

Thank you for watching, and we can't wait to see what you create!`,
  },
  {
    id: 'youtube-intro',
    label: 'YouTube Intro',
    content: `Hey everyone, welcome back to the channel!

If you've ever tried filming a video without memorizing every single line, you know how frustrating it is to keep glancing down at your notes.

In today's video, I'm going to show you three simple techniques to deliver your lines with confidence, keep your pacing tight, and cut your editing time in half.

Let's jump right into tip number one.`,
  },
  {
    id: 'investor-pitch',
    label: 'Investor Pitch',
    content: `Good morning. I'm thrilled to share what we've been building.

Every day, millions of creators, educators, and remote teams record video updates — yet most still struggle with awkward cuts and unnatural eye contact.

Our platform combines an adaptive teleprompter with instant browser-based video capture, requiring zero downloads and zero setup.

Over the last quarter, we've grown organically through word of mouth, and we're just getting started. Let's walk through the numbers.`,
  },
]
