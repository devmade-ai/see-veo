// One CV section by id, shared by the game cards and the reading view.

import type { SectionId } from '../data/cv-data'
import type { UpdateCheckResult } from '../hooks/usePWAUpdate'
import CvContact from './CvContact'
import CvEducation from './CvEducation'
import CvExperience from './CvExperience'
import CvProfile from './CvProfile'
import CvProjects from './CvProjects'
import CvSkills from './CvSkills'

export interface AppActions {
  canInstall: boolean
  isInstalled: boolean
  onInstall: () => void
  showManualInstructions: boolean
  onShowInstructions: () => void
  onCheckForUpdates: () => Promise<UpdateCheckResult>
}

interface CvSectionContentProps extends AppActions {
  id: SectionId
  reading?: boolean
}

export default function CvSectionContent({ id, ...contact }: CvSectionContentProps) {
  switch (id) {
    case 'profile':
      return <CvProfile />
    case 'experience':
      return <CvExperience />
    case 'skills':
      return <CvSkills />
    case 'projects':
      return <CvProjects />
    case 'education':
      return <CvEducation />
    case 'contact':
      return <CvContact {...contact} />
  }
}
