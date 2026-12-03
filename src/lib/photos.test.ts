import { describe, expect, it } from 'vitest'
import { toDashboard } from '@/lib/data/zohoSource'
import { photoOf, photoUrl, rememberPhoto } from './photos'

describe('user photos (Users.Image)', () => {
  it('reads the URL from a linked image, a plain URL or a Creator file path', () => {
    expect(photoUrl('<img src = "https://contacts.zoho.com/file?ID=1&amp;fs=original" border = "0"></img>')).toBe('https://contacts.zoho.com/file?ID=1&fs=original')
    expect(photoUrl('https://x.zoho.com/p.jpg')).toBe('https://x.zoho.com/p.jpg')
    expect(photoUrl('/api/v2/a/b/report/All_Users/1/Image/download')).toBe('https://creator.zoho.com/api/v2/a/b/report/All_Users/1/Image/download')
    expect(photoUrl('')).toBe('')
    expect(photoUrl(null)).toBe('')
    expect(photoUrl('<img src="javascript:alert(1)">')).toBe('')
  })
  it('keeps one photo per person name', () => {
    rememberPhoto('Rafaqat Ali', '<img src="https://x.zoho.com/r.jpg">')
    rememberPhoto('Nobody', '')
    expect(photoOf(' rafaqat ali ')).toBe('https://x.zoho.com/r.jpg')
    expect(photoOf('Nobody')).toBe('')
  })
  it('Widget.project_dashboard gives every active user photo (user_photos)', () => {
    toDashboard({ records: [], user: 'Pankaj', user_photo: '', user_photos: [{ Name: 'Rasheed', Photo: '<img src = "https://x.zoho.com/ra.jpg" border = "0"></img>' }] })
    expect(photoOf('Rasheed')).toBe('https://x.zoho.com/ra.jpg')
  })
})
