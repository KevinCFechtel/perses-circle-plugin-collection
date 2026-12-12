package model

import "github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"

#Icon: "server" | "storage" | "router" | "network" | "wifi" | "container" |
	"monitoring" | "shield" | "dns" | "rss" | "database" | "terminal" |
	"settings" | "cloud" | "globe" | "activity" | "dashboard" | "backup" | "git" | "link"

// Extend the shared root-relative and HTTP(S) constraint with page-relative references.
#Relative: =~"^(?:[?#]|[^:/?#]+(?:[/?#]|$))"
#URL:      (common.#Link | #Relative) & !~"[\\\\\\p{Cc}\\p{Z}\\x{FEFF}]"

#Link: {
	name:          common.#Nonempty
	url:           #URL
	icon?:         #Icon
	description?:  common.#Nonempty
	openInNewTab?: bool
}

#Group: {
	title?:       common.#Nonempty
	description?: common.#Nonempty
	links:        [...#Link]
}

kind: "CircleLinks"
spec: close({
	layout?:           "grid" | "list"
	density?:          "normal" | "compact"
	openInNewTab?:     bool
	showExternalIcon?: bool
	groups?:           [...#Group]
})
