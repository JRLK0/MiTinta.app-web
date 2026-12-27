import book from './art/book.webp'
import gem from './art/gem.webp'
import './identity.css'

export function Wordmark({ home }: { home: string }) {
  return <a className="story-mark" href={home} aria-label="MiTinta, inicio">
    <strong><svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M13 81C15 35 56 27 98 4Q86 39 61 51L72 48Q59 62 40 67L51 66Q36 78 13 81Z" />
      <path d="M4 97Q28 53 82 23" fill="none" stroke="currentColor" strokeWidth="6"/>
      <path d="M4 97Q28 53 82 23" fill="none" stroke="var(--paper)" strokeWidth="2"/>
    </svg>MiTinta</strong>
    <span>Disney Lorcana</span>
  </a>
}

export function InkSky() {
  return <div className="story-sky" aria-hidden="true"><i /><i /></div>
}

export function StoryBook() {
  return <img className="story-book" alt="" src={book} width="768" height="384" />
}

export function Jewel() {
  return <img className="story-jewel" alt="" src={gem} width="56" height="56" />
}

export function Glint() {
  return <svg className="story-glint" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C13 9 15 11 24 12C15 13 13 15 12 24C11 15 9 13 0 12C9 11 11 9 12 0Z" />
  </svg>
}
