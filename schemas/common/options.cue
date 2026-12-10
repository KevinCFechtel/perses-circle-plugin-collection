package common

import (
	"strings"

	perses "github.com/perses/shared/cue/common"
)

#Nonempty: strings.MinRunes(1)
#Query:    int & >=0 & <1000
#State:    "ok" | "warning" | "critical" | "unknown" | "noData"
#ID:       =~"^[a-zA-Z][a-zA-Z0-9_-]*$"

// Paths or HTTP(S) links without credentials. Label substitutions cannot change the host.
#Link: =~"(?i)^(?:/(?:$|[^/\\\\[:space:][:cntrl:]])|https?://[^/@?#{}\\\\[:space:][:cntrl:]]+(?:[/?#]|$))" &
	!~"[\\\\[:space:][:cntrl:]]" &
	!~"(?i)^https?://[^/?#]*@"

#Presentation: {
	format?: perses.#format & {
		decimalPlaces?: int & >=0 & <=12
	}
	calculation?:       "last" | "last-number" | "min" | "max" | "mean" | "sum"
	staleAfterSeconds?: number & >=0
	mappings?: [...{
		equals: number | string | bool
		text?:  #Nonempty
		state?: #State
	}]
	thresholds?: [...{
		value: number
		state: #State
	}]
}

#SeriesOptions: {
	#Presentation
	name?:  #Nonempty
	color?: =~"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$"
}

#Selector: {
	query: #Query
	match?: [...{
		label: #Nonempty
		value: string
	}]
}

#SeriesRule: {
	#SeriesOptions
	#Selector
}

#Base: {
	#SeriesOptions
	density?: "normal" | "compact"
	series?: [...#SeriesRule]
}
