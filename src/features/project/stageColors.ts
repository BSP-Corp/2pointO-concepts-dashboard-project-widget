/** Stage colours of the 2.0 Concepts pipeline: [bar, chip background, chip text] — by stage position, repeating after 15 */
export const STAGE_COLORS: [string, string, string][] = [
  ['#8cc152', '#eef7dc', '#4b7a1c'],
  ['#a9cdef', '#eaf3fc', '#2f6aa8'],
  ['#b4b4f2', '#eeeefd', '#4b4bb0'],
  ['#e3a4ef', '#f9ebfc', '#8e3aa3'],
  ['#f2b896', '#fdeee5', '#a8552a'],
  ['#f6d79a', '#fdf5e3', '#8a5d14'],
  ['#a8ddd2', '#e9f7f4', '#2d7a6a'],
  ['#a9dcaa', '#ebf7eb', '#2f7a33'],
  ['#a9cdef', '#eaf3fc', '#2f6aa8'],
  ['#b4b4f2', '#eeeefd', '#4b4bb0'],
  ['#f2b896', '#fdeee5', '#a8552a'],
  ['#e3a4ef', '#f9ebfc', '#8e3aa3'],
  ['#a3d9c0', '#e8f6ef', '#23795a'],
  ['#a8ddd2', '#e9f7f4', '#2d7a6a'],
  ['#c3c8d2', '#f1f3f7', '#4a4f58'],
]
export const stageColor = (index: number): [string, string, string] => (index < 0 ? ['#c3c8d2', '#f1f3f7', '#6b7280'] : STAGE_COLORS[index % STAGE_COLORS.length])

/** Person colours of the hours donut (Home cards) */
export const PERSON_COLORS = ['#5b6ee8', '#8cc152', '#f0b44c', '#e07b3c', '#a855f7', '#3b9ae8', '#2d7a6a', '#e3a4ef', '#a8323f', '#6b7280', '#23795a', '#f2b896', '#4b4bb0']
