package model

import "github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"

kind: "CircleBars"
spec: close({
	common.#Base
	sort?:  "asc" | "desc"
	top?:   int & >=1
	scale?: "auto" | "percent100" | "percent1"
	max?:   number & >0
})
