import { memo } from "@wordpress/element";
import FieldPreview from "./FieldPreview";
import FieldSettings from './FieldSettings';

const Field = ( { field, parent = '', ...fieldActions } ) => field.type && (
	<>
		<FieldPreview field={ field } parent={ parent } { ...fieldActions } />
		<FieldSettings field={ field } parent={ parent } { ...fieldActions } />
	</>
);

export default memo( Field, ( prev, next ) => {
	delete prev.field.fields;
	delete next.field.fields;

	return prev.parent === next.parent && ( prev.field === next.field || JSON.stringify( prev.field ) === JSON.stringify( next.field ) );
} );
