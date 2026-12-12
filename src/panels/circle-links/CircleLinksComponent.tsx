import OpenInNew from 'mdi-material-ui/OpenInNew';
import type { ReactElement } from 'react';
import { PanelFrame } from '../../components/PanelFrame';
import type { CircleLink, CircleLinksProps } from './circle-links-types';
import { linkIcons } from './icons';
import { launcherHref } from './url';
import './circle-links.css';

function LinkEntry({ link, openInNewTab, showExternalIcon }: {
  link: CircleLink;
  openInNewTab: boolean;
  showExternalIcon: boolean;
}): ReactElement {
  const href = launcherHref(link.url);
  const newTab = link.openInNewTab ?? openInNewTab;
  const external = showExternalIcon && href && /^https?:\/\//i.test(href)
    && new URL(href).origin !== globalThis.location?.origin;
  const Icon = (link.icon && Object.hasOwn(linkIcons, link.icon) ? linkIcons[link.icon] : linkIcons.link).component;
  const content = (
    <>
      <Icon className="cp-links-icon" aria-hidden="true" />
      <span className="cp-links-text">
        <strong>{link.name}</strong>
        {link.description && <span className="cp-links-description">{link.description}</span>}
        {!href && <span className="cp-links-description">Invalid URL</span>}
        {external && <>{' '}<span className="cp-sr">(external link)</span></>}
        {href && newTab && <>{' '}<span className="cp-sr">(opens in a new tab)</span></>}
      </span>
      {external && <OpenInNew className="cp-links-external" aria-hidden="true" />}
    </>
  );
  return href ? (
    <a className="cp-links-entry" href={href} target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}>
      {content}
    </a>
  ) : (
    <div className="cp-links-entry">{content}</div>
  );
}

export function CircleLinksComponent({ spec, definition }: CircleLinksProps): ReactElement {
  const { layout = 'grid', density, openInNewTab = false, showExternalIcon = true } = spec;
  const groups = spec.groups?.filter((group) => group.links.length > 0) ?? [];
  return (
    <PanelFrame density={density} hasContent={groups.length > 0} emptyMessage="No links configured">
      <nav className="cp-links-groups" aria-label={definition?.spec.display?.name || 'Application links'}>
        {groups.map((group, index) => (
          <section className="cp-links-group" key={index}>
            {group.title && <h3>{group.title}</h3>}
            {group.description && <p className="cp-links-description">{group.description}</p>}
            <ul className="cp-links" data-layout={layout}>
              {group.links.map((link, position) => (
                <li key={position}>
                  <LinkEntry link={link} openInNewTab={openInNewTab}
                    showExternalIcon={layout === 'list' && showExternalIcon} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </PanelFrame>
  );
}
