import { applyUpdate, useUpdate } from '../app/update'
import { useLibrary } from '../app/library'
import { useUserData } from '../storage/userData'
import { strings } from '../strings'
import { button } from './styles'

/** Result of the last action, and a warning while progress cannot be saved. */
export function Notices() {
  const notice = useLibrary((library) => library.notice)
  const saveFailed = useUserData((data) => data.saveFailed)
  const updateReady = useUpdate((update) => update.ready)
  return (
    <>
      {updateReady && (
        <p className="mb-5 flex items-center justify-between gap-3 rounded-[20px] bg-page p-3 pl-4 text-[15px]">
          {strings.update.ready}
          <button type="button" className={`${button} shrink-0`} onClick={applyUpdate}>
            {strings.update.apply}
          </button>
        </p>
      )}
      <p role="status" className="text-[15px] whitespace-pre-line text-soft not-empty:mb-4">
        {notice}
      </p>
      {saveFailed && (
        <p role="alert" className="mb-5 rounded-[20px] border border-focus p-4 text-[15px]">
          {strings.progressNotSaved}
        </p>
      )}
    </>
  )
}
