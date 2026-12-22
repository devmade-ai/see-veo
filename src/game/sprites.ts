// The runner's pixel art. 10-wide bitmaps: K/@ = ink, A = amber, W = paper (eye).

export type Sprite = string[]

export const SPRITE_PIXEL = 4

export const sprites: Record<'idle' | 'run1' | 'run2' | 'jump', Sprite> = {
  idle: [
    '...KKK....', '...KKK....', '...KWK....', '...KKK....', '..KKKKK...',
    '..KKKKK@@.', '.KKKKKK@@.', '..KKKKK...', '..KKKKK...', '...K.K....',
    '...K.K....', '...K.K....', '..KK.KK...',
  ],
  run1: [
    '...KKK....', '...KKK....', '...KWK....', '...KKK....', '..KKKKK...',
    '..KKKKK@@.', '.KKKKKK@@.', '..KKKKK...', '..KKKKK...', '...KK.....',
    '..KK......', '.KK...KK..', '.K.....KK.',
  ],
  run2: [
    '...KKK....', '...KKK....', '...KWK....', '...KKK....', '..KKKKK...',
    '..KKKKK@@.', '.KKKKKK@@.', '..KKKKK...', '..KKKKK...', '.....KK...',
    '......KK..', '..KK...KK.', '.KK.....K.',
  ],
  jump: [
    '...KKK....', '...KKK....', '...KWK....', '...KKK....', 'K.KKKKK.A.',
    'K.KKKKK@@.', '.KKKKKK@@.', '..KKKKK...', '..KKKKK...', '..KK.KK...',
    '.KK...KK..', '.KK...KK..', '..........',
  ],
}
