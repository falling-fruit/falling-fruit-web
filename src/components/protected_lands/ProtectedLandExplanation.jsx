import { useTranslation } from 'react-i18next'
import styled from 'styled-components'

const hostnameOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const regulationsLinkLabel = (url, urls) => {
  const host = hostnameOf(url)
  if (urls.filter((other) => hostnameOf(other) === host).length < 2) {
    return host
  }
  try {
    const { pathname, search } = new URL(url)
    return `${host}${pathname}${search}`
  } catch {
    return url
  }
}

const RegulationsLink = styled.a`
  text-decoration: underline;
  color: ${({ theme }) => theme.orange};
`

const RegulationsLinks = ({ regulationsUrls }) => (
  <>
    {regulationsUrls.map((url, index) => (
      <span key={url}>
        {index > 0 && ', '}
        <RegulationsLink href={url} target="_blank" rel="noopener noreferrer">
          {regulationsLinkLabel(url, regulationsUrls)}
        </RegulationsLink>
      </span>
    ))}
  </>
)

const SmallText = styled.div`
  font-size: 0.85em;
`

const ProtectedLandExplanation = ({ regulationsUrls = [] }) => {
  const { t } = useTranslation()

  return (
    <SmallText>
      <div>{t('locations.protected_lands.explanation')}</div>
      {regulationsUrls.length > 0 && (
        <div>
          <RegulationsLinks regulationsUrls={regulationsUrls} />
        </div>
      )}
    </SmallText>
  )
}

export default ProtectedLandExplanation
