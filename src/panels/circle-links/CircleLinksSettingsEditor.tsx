import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';
import { DensityField, EditorFrame, Flag, FormGrid, ListEditor, SelectField, TextField, updateOption } from '../../components/editors/Fields';
import type { CircleLink, CircleLinksOptions, LinkGroup } from './circle-links-types';
import type { LinkIcon } from './icons';
import { linkIcons } from './icons';
import { launcherHref } from './url';

const iconChoices = (Object.keys(linkIcons) as LinkIcon[]).map((value) => ({ value, label: linkIcons[value].label }));
const tabChoices = [
  { value: 'same-tab', label: 'Same tab', openInNewTab: false },
  { value: 'new-tab', label: 'New tab', openInNewTab: true },
] as const;

export function CircleLinksSettingsEditor({ value, onChange, isReadonly }: OptionsEditorProps<CircleLinksOptions>): ReactElement {
  return (
    <EditorFrame title="Link launcher" readonly={isReadonly}>
      <FormGrid>
        <SelectField label="Layout" value={value.layout === 'list' ? 'list' : undefined}
          options={[{ value: 'list', label: 'List' }]} fallback="Grid (default)"
          onChange={(layout) => onChange(updateOption(value, 'layout', layout))} />
        <DensityField value={value} onChange={onChange} />
        <Flag label="Open links in a new tab by default" value={value.openInNewTab}
          onChange={(openInNewTab) => onChange({ ...value, openInNewTab })} />
        <Flag label="Show an icon for external links in List" value={value.showExternalIcon ?? true}
          onChange={(showExternalIcon) => onChange({ ...value, showExternalIcon })} />
      </FormGrid>
      <small>Leave a group’s title and description blank to show a plain set of links.</small>
      <ListEditor<LinkGroup> label="Groups" entryLabel="group" items={value.groups} add={() => ({ links: [] })} reorder
        onChange={(groups) => onChange(updateOption(value, 'groups', groups))}>
        {(group, updateGroup) => (
          <>
            <FormGrid>
              <TextField label="Group title" value={group.title}
                onChange={(title) => updateGroup(updateOption(group, 'title', title))} />
              <TextField label="Group description" value={group.description}
                onChange={(description) => updateGroup(updateOption(group, 'description', description))} />
            </FormGrid>
            <ListEditor<CircleLink> label="Links" entryLabel="link" items={group.links} add={() => ({ name: 'New link', url: '/' })} reorder
              onChange={(links) => updateGroup({ ...group, links: links ?? [] })}>
              {(link, updateLink) => (
                <FormGrid>
                  <TextField label="Name" value={link.name} required
                    onChange={(name) => updateLink({ ...link, name: name ?? link.name })} />
                  <TextField label="URL" value={link.url} required validate={(url) => launcherHref(url) !== undefined}
                    hint="HTTP(S) URL or a relative Perses link."
                    onChange={(url) => updateLink({ ...link, url: url ?? link.url })} />
                  <SelectField label="Icon" value={link.icon} options={iconChoices} fallback="Default link icon"
                    onChange={(icon) => updateLink(updateOption(link, 'icon', icon))} />
                  <TextField label="Description" value={link.description}
                    onChange={(description) => updateLink(updateOption(link, 'description', description))} />
                  <SelectField label="Open in" options={tabChoices} fallback="Use panel default"
                    value={tabChoices.find((choice) => choice.openInNewTab === link.openInNewTab)?.value}
                    onChange={(tab) => updateLink(updateOption(link, 'openInNewTab',
                      tabChoices.find((choice) => choice.value === tab)?.openInNewTab))} />
                </FormGrid>
              )}
            </ListEditor>
          </>
        )}
      </ListEditor>
    </EditorFrame>
  );
}
