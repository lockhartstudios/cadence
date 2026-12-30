import { useLibrary } from '../app/library'
import { useUserData } from '../storage/userData'
import { strings } from '../strings'

/** Result of the last action, and a warning while progress cannot be saved. */
export function Notices() {
  const notice = useLibrary((library) => library.notice)
  const saveFailed = useUserData((data) => data.saveFailed)
  return (
    <>
      <p role="status" className="whitespace-pre-line text-soft not-empty:mb-4">
        {notice}
      </p>
      {saveFailed && (
        <p role="alert" className="mb-4 rounded-lg border border-focus p-3">
          {strings.progressNotSaved}
        </p>
      )}
    </>
  )
}
