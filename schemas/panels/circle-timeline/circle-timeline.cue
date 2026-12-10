package model

import "github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"

kind: "CircleTimeline"
spec: close({
	common.#Base
	showLast?:         bool
	showAvailability?: bool
	showX?:            bool
	baseState?:        common.#State
	sampleSeconds?:    number & >0
})
