export interface PcRequirement {
  os: string
  cpu: string
  ram: string
  gpu: string
  storage: string
}

export interface GameRequirements {
  minimum: PcRequirement
  recommended: PcRequirement
}

/**
 * Curated reference specs for the discovery catalogue.
 * They are kept separately so the catalogue and the source switch stay clean.
 */
export const discoverRequirements: Record<string, GameRequirements> = {
  'elden-ring': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-8400 / Ryzen 5 2600',
      ram: '12 GB',
      gpu: 'GTX 1060 3GB / RX 580 4GB',
      storage: '60 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700K / Ryzen 5 3600X',
      ram: '16 GB',
      gpu: 'GTX 1070 8GB / RX Vega 56',
      storage: '60 GB SSD',
    },
  },
  'cyberpunk-2077': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i7-6700 / Ryzen 5 1600',
      ram: '12 GB',
      gpu: 'GTX 1060 6GB / RX 580 8GB',
      storage: '70 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-12700 / Ryzen 7 7800X3D',
      ram: '16 GB',
      gpu: 'RTX 2060 Super / RX 5700 XT',
      storage: '70 GB SSD',
    },
  },
  'black-myth-wukong': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-8400 / Ryzen 5 1600',
      ram: '16 GB',
      gpu: 'GTX 1060 6GB / RX 580 8GB',
      storage: '130 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-9700 / Ryzen 5 5500',
      ram: '16 GB',
      gpu: 'RTX 2060 / RX 5700 XT',
      storage: '130 GB SSD',
    },
  },
  'red-dead-redemption-2': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-2500K / Ryzen 5 1500X',
      ram: '8 GB',
      gpu: 'GTX 770 2GB / RX 470 4GB',
      storage: '150 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i7-4770K / Ryzen 5 1500X',
      ram: '12 GB',
      gpu: 'GTX 1060 6GB / RX 480 4GB',
      storage: '150 GB SSD',
    },
  },
  'the-witcher-3': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Core i5-2500K / Phenom II X4 940',
      ram: '6 GB',
      gpu: 'GTX 660 / HD 7870',
      storage: '35 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i7-3770 / Ryzen 5 1600',
      ram: '8 GB',
      gpu: 'GTX 1070 / RX 580',
      storage: '35 GB SSD',
    },
  },
  'horizon-forbidden-west': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i3-8100 / Ryzen 3 1300X',
      ram: '16 GB',
      gpu: 'GTX 1650 4GB / RX 5500 XT',
      storage: '150 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i5-8600 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'RTX 3060 / RX 6600 XT',
      storage: '150 GB SSD',
    },
  },
  'god-of-war-ragnarok': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-8600 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'GTX 1060 6GB / RX 5500 XT',
      storage: '190 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i5-10600 / Ryzen 5 5600',
      ram: '16 GB',
      gpu: 'RTX 2060 Super / RX 6600 XT',
      storage: '190 GB SSD',
    },
  },
  starfield: {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-7600 / Ryzen 5 2600X',
      ram: '16 GB',
      gpu: 'GTX 1070 / RX 5700',
      storage: '125 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i5-10600K / Ryzen 5 3600X',
      ram: '16 GB',
      gpu: 'RTX 2080 / RX 6800 XT',
      storage: '125 GB SSD',
    },
  },
  'hogwarts-legacy': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-6600 / Ryzen 5 1400',
      ram: '16 GB',
      gpu: 'GTX 960 4GB / RX 470 4GB',
      storage: '85 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'GTX 1080 Ti / RX 5700 XT',
      storage: '85 GB SSD',
    },
  },
  'resident-evil-4': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-7500 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 1050 Ti / RX 560',
      storage: '60 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'RTX 2060 / RX 5700',
      storage: '60 GB SSD',
    },
  },
  'death-stranding': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-3470 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 1050 3GB / RX 560 4GB',
      storage: '80 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i7-3770 / Ryzen 5 1600',
      ram: '8 GB',
      gpu: 'GTX 1060 6GB / RX 590',
      storage: '80 GB SSD',
    },
  },
  sekiro: {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Core i3-2100 / Ryzen 3 1200',
      ram: '4 GB',
      gpu: 'GTX 760 / RX 470',
      storage: '25 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-2500K / Ryzen 5 1400',
      ram: '8 GB',
      gpu: 'GTX 970 / RX 570',
      storage: '25 GB SSD',
    },
  },
  'it-takes-two': {
    minimum: {
      os: 'Windows 8.1 64-bit',
      cpu: 'Core i3-2100T / Ryzen 3 1300X',
      ram: '8 GB',
      gpu: 'GTX 660 / RX 560',
      storage: '50 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-3570K / Ryzen 5 1600',
      ram: '8 GB',
      gpu: 'GTX 980 / RX 5700',
      storage: '50 GB SSD',
    },
  },
  'alan-wake-2': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-7600K / Ryzen 5 2600',
      ram: '16 GB',
      gpu: 'RTX 2060 / RX 6600',
      storage: '90 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-10700 / Ryzen 7 3700X',
      ram: '16 GB',
      gpu: 'RTX 3070 / RX 6800',
      storage: '90 GB SSD',
    },
  },
  'ghost-of-tsushima': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-8600 / Ryzen 5 3600',
      ram: '8 GB',
      gpu: 'GTX 960 / RX 5500 XT',
      storage: '75 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i5-11400 / Ryzen 5 5600',
      ram: '16 GB',
      gpu: 'RTX 2060 / RX 5700',
      storage: '75 GB SSD',
    },
  },
  'persona-5-royal': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-6500 / Ryzen 5 1400',
      ram: '8 GB',
      gpu: 'GTX 760 / RX 560',
      storage: '40 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700 / Ryzen 5 3600',
      ram: '8 GB',
      gpu: 'GTX 1060 / RX 580',
      storage: '40 GB SSD',
    },
  },
  'monster-hunter-world': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Core i5-4460 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 760 / RX 560',
      storage: '48 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i7-3770 / Ryzen 5 1500X',
      ram: '8 GB',
      gpu: 'GTX 1060 / RX 570',
      storage: '48 GB SSD',
    },
  },
  'dark-souls-iii': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Core i3-2100 / Ryzen 3 1200',
      ram: '4 GB',
      gpu: 'GTX 750 Ti / RX 470',
      storage: '25 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-2500K / Ryzen 5 1400',
      ram: '8 GB',
      gpu: 'GTX 970 / RX 570',
      storage: '25 GB SSD',
    },
  },
  'hollow-knight': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Intel Core i3',
      ram: '4 GB',
      gpu: 'GTX 630 / Intel HD 4000',
      storage: '9 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Intel Core i5',
      ram: '8 GB',
      gpu: 'GTX 960',
      storage: '9 GB SSD',
    },
  },
  'stardew-valley': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: '2.0 GHz dual core',
      ram: '2 GB',
      gpu: '256 MB video memory',
      storage: '1 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: '2.5 GHz quad core',
      ram: '4 GB',
      gpu: '512 MB video memory',
      storage: '1 GB SSD',
    },
  },
  terraria: {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: '2.0 GHz dual core',
      ram: '2 GB',
      gpu: '128 MB video memory',
      storage: '200 MB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: '2.5 GHz quad core',
      ram: '4 GB',
      gpu: '512 MB video memory',
      storage: '200 MB SSD',
    },
  },
  'portal-2': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Dual core 2.0 GHz',
      ram: '2 GB',
      gpu: 'DX9 256 MB',
      storage: '8 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Quad core 3.0 GHz',
      ram: '4 GB',
      gpu: 'DX10 512 MB',
      storage: '8 GB SSD',
    },
  },
  'half-life-alyx': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-7500 / Ryzen 5 1600',
      ram: '12 GB',
      gpu: 'GTX 1060 6GB',
      storage: '60 GB + VR 头显',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-9700 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'RTX 2070',
      storage: '60 GB SSD + VR 头显',
    },
  },
  'forza-horizon-5': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-4460 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 970 / RX 470',
      storage: '110 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700 / Ryzen 5 3600',
      ram: '16 GB',
      gpu: 'RTX 2070 / RX 5700 XT',
      storage: '110 GB SSD',
    },
  },
  'diablo-iv': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-2500K / Ryzen 3 1300X',
      ram: '8 GB',
      gpu: 'GTX 660 / RX 5500 XT',
      storage: '90 GB SSD',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-8700K / Ryzen 7 2700X',
      ram: '16 GB',
      gpu: 'RTX 2060 / RX 5700 XT',
      storage: '90 GB SSD',
    },
  },
  'the-elder-scrolls-v-skyrim': {
    minimum: {
      os: 'Windows 7 64-bit',
      cpu: 'Core i5-750 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 470 / RX 470',
      storage: '12 GB',
    },
    recommended: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-2400 / Ryzen 5 1600',
      ram: '8 GB',
      gpu: 'GTX 780 / RX 580',
      storage: '12 GB SSD',
    },
  },
  'final-fantasy-vii-remake': {
    minimum: {
      os: 'Windows 10 64-bit',
      cpu: 'Core i5-3330 / Ryzen 3 1200',
      ram: '8 GB',
      gpu: 'GTX 780 / RX 480',
      storage: '100 GB',
    },
    recommended: {
      os: 'Windows 11 64-bit',
      cpu: 'Core i7-3770 / Ryzen 5 3600',
      ram: '12 GB',
      gpu: 'RTX 2060 / RX 5700',
      storage: '100 GB SSD',
    },
  },
}

export const requirementFields: Array<{ key: keyof PcRequirement; label: string }> = [
  { key: 'os', label: '系统' },
  { key: 'cpu', label: '处理器' },
  { key: 'ram', label: '内存' },
  { key: 'gpu', label: '显卡' },
  { key: 'storage', label: '存储' },
]
