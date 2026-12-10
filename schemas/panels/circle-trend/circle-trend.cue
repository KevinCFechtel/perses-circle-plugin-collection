package model

import "github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"

kind: "CircleTrend"
spec: close({
	common.#Base
	mode?:           "combined" | "separate" | "series-list"
	style?:          "line" | "area" | "sparkline"
	min?:            number
	max?:            number
	showX?:          bool
	showY?:          bool
	showStats?:      bool
	showThresholds?: bool
	sharedScale?:    bool
	connectGaps?:    bool
	if min != _|_ {
		if max != _|_ {
			_validMax: true & (max > min)
		}
	}
})
