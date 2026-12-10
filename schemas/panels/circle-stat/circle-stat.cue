package model

import "github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"

#Item: {
	common.#SeriesRule
	valueLabel?:  common.#Nonempty
	icon?:        "host" | "network" | "disk" | "clock" | "chip" | "info"
	group?:       common.#Nonempty
	header?:      bool
	sparkline?:   bool
	progressMax?: number & >0
	link?:        common.#Link
}

kind: "CircleStat"
spec: close({
	common.#Base
	layout?:  "single" | "horizontal" | "vertical" | "grid" | "key-value" | "grouped"
	columns?: int & >=1 & <=8
	items?:   [...#Item]
})
